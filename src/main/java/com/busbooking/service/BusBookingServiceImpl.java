package com.busbooking.service;

import com.busbooking.dto.BusBookingDTO;
import com.busbooking.entity.BusBooking;
import com.busbooking.exception.BadRequestException;
import com.busbooking.exception.ResourceNotFoundException;
import com.busbooking.repository.BusRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class BusBookingServiceImpl implements BusBookingService {

    private static final BigDecimal MAX_FARE = new BigDecimal("99999999.99");

    private final BusRepository repository;

    public BusBookingServiceImpl(BusRepository repository) {
        this.repository = repository;
    }

    @Override
    public BusBookingDTO addTicket(BusBookingDTO dto) {
        validate(dto);
        String bus = dto.getBusNumber().trim().toUpperCase();
        if (repository.existsByBusNumberIgnoreCaseAndTravelDateAndSeatNumber(bus, dto.getTravelDate(), dto.getSeatNumber())) {
            throw new BadRequestException("Seat " + dto.getSeatNumber() + " is already booked on bus " + bus
                    + " for " + dto.getTravelDate() + ".");
        }
        BusBooking entity = toEntity(dto);
        entity.setBookingId(null);
        entity.setBookingDateTime(java.time.LocalDateTime.now());
        return toDTO(repository.save(entity));
    }

    @Override
    @Transactional(readOnly = true)
    public List<BusBookingDTO> getAllTickets() {
        return repository.findAll().stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public BusBookingDTO getTicketById(Integer id) {
        return toDTO(findOrThrow(id));
    }

    @Override
    public BusBookingDTO updateTicket(Integer id, BusBookingDTO dto) {
        BusBooking existing = findOrThrow(id);
        validate(dto);
        String bus = dto.getBusNumber().trim().toUpperCase();
        // The booking may keep its own seat; only conflicts with OTHER bookings are rejected.
        if (repository.existsByBusNumberIgnoreCaseAndTravelDateAndSeatNumberAndBookingIdNot(
                bus, dto.getTravelDate(), dto.getSeatNumber(), id)) {
            throw new BadRequestException("Seat " + dto.getSeatNumber() + " is already booked on bus " + bus
                    + " for " + dto.getTravelDate() + ".");
        }
        BusBooking updated = toEntity(dto);
        updated.setBookingId(existing.getBookingId());
        updated.setBookingDateTime(existing.getBookingDateTime());
        return toDTO(repository.save(updated));
    }

    @Override
    public void cancelTicket(Integer id) {
        repository.delete(findOrThrow(id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<BusBookingDTO> getRouteReport(String source, String destination) {
        if (isBlank(source) || isBlank(destination)) {
            throw new BadRequestException("Both source and destination are required for the route report.");
        }
        return repository.findBySourceIgnoreCaseAndDestinationIgnoreCase(source.trim(), destination.trim())
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<BusBookingDTO> getDateReport(LocalDate travelDate) {
        if (travelDate == null) {
            throw new BadRequestException("Travel date is required for the date report.");
        }
        return repository.findByTravelDate(travelDate).stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<BusBookingDTO> getPassengerReport(String passengerName) {
        if (isBlank(passengerName)) {
            throw new BadRequestException("Passenger name is required for the passenger report.");
        }
        return repository.findByPassengerNameIgnoreCase(passengerName.trim())
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    // ---------------------------------------------------------------- validation

    private void validate(BusBookingDTO d) {
        if (d == null) {
            throw new BadRequestException("Booking details are required.");
        }
        List<String> errors = new ArrayList<>();

        if (isBlank(d.getPassengerName())) {
            errors.add("Passenger name is required.");
        } else if (d.getPassengerName().trim().length() > 100) {
            errors.add("Passenger name must not exceed 100 characters.");
        } else if (!d.getPassengerName().trim().matches("\\p{L}[\\p{L} .'-]*")) {
            errors.add("Passenger name may contain only letters, spaces, dots, hyphens and apostrophes.");
        }

        if (isBlank(d.getBusNumber())) {
            errors.add("Bus number is required.");
        } else if (d.getBusNumber().trim().length() > 20) {
            errors.add("Bus number must not exceed 20 characters.");
        } else if (!d.getBusNumber().trim().matches("[A-Za-z0-9 -]+")) {
            errors.add("Bus number may contain only letters, digits, spaces and hyphens.");
        }

        if (isBlank(d.getSource())) {
            errors.add("Source is required.");
        } else if (d.getSource().trim().length() > 50) {
            errors.add("Source must not exceed 50 characters.");
        }

        if (isBlank(d.getDestination())) {
            errors.add("Destination is required.");
        } else if (d.getDestination().trim().length() > 50) {
            errors.add("Destination must not exceed 50 characters.");
        }

        if (!isBlank(d.getSource()) && !isBlank(d.getDestination())
                && d.getSource().trim().equalsIgnoreCase(d.getDestination().trim())) {
            errors.add("Source and destination must not be the same.");
        }

        if (d.getTravelDate() == null) {
            errors.add("Travel date is required.");
        } else if (d.getTravelDate().isBefore(LocalDate.now())) {
            errors.add("Travel date must be today or a future date.");
        }

        if (d.getSeatNumber() == null) {
            errors.add("Seat number is required.");
        } else if (d.getSeatNumber() < 1 || d.getSeatNumber() > 50) {
            errors.add("Seat number must be between 1 and 50.");
        }

        if (d.getTicketFare() == null) {
            errors.add("Ticket fare is required.");
        } else if (d.getTicketFare().compareTo(BigDecimal.ZERO) <= 0) {
            errors.add("Ticket fare must be greater than zero.");
        } else if (d.getTicketFare().compareTo(MAX_FARE) > 0) {
            errors.add("Ticket fare is too large (maximum 99999999.99).");
        }

        if (!errors.isEmpty()) {
            throw new BadRequestException(String.join(" ", errors));
        }
    }

    private boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }

    private BusBooking findOrThrow(Integer id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking with ID " + id + " was not found."));
    }

    // ---------------------------------------------------------------- mapping

    private BusBooking toEntity(BusBookingDTO d) {
        return new BusBooking(
                d.getBookingId(),
                d.getPassengerName().trim(),
                d.getBusNumber().trim().toUpperCase(),
                d.getSource().trim(),
                d.getDestination().trim(),
                d.getTravelDate(),
                d.getSeatNumber(),
                d.getTicketFare().setScale(2, RoundingMode.HALF_UP));
  
    }

    private BusBookingDTO toDTO(BusBooking e) {
        BusBookingDTO d = new BusBookingDTO(e.getBookingId(), e.getPassengerName(), e.getBusNumber(),
                e.getSource(), e.getDestination(), e.getTravelDate(), e.getSeatNumber(), e.getTicketFare());
        d.setBookingDateTime(e.getBookingDateTime());
        return d;
    }
}
