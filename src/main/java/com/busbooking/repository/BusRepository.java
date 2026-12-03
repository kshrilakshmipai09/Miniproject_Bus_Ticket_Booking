package com.busbooking.repository;

import com.busbooking.entity.BusBooking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface BusRepository extends JpaRepository<BusBooking, Integer> {

    List<BusBooking> findBySourceIgnoreCaseAndDestinationIgnoreCase(String source, String destination);

    List<BusBooking> findByTravelDate(LocalDate travelDate);

    List<BusBooking> findByPassengerNameIgnoreCase(String passengerName);

    // Duplicate seat check for new bookings
    boolean existsByBusNumberIgnoreCaseAndTravelDateAndSeatNumber(String busNumber, LocalDate travelDate, Integer seatNumber);

    // Duplicate seat check for updates (ignores the booking being updated)
    boolean existsByBusNumberIgnoreCaseAndTravelDateAndSeatNumberAndBookingIdNot(
            String busNumber, LocalDate travelDate, Integer seatNumber, Integer bookingId);
}
