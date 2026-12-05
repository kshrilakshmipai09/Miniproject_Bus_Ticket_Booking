package com.busbooking.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "BusBookings",
       uniqueConstraints = @UniqueConstraint(name = "uk_bus_date_seat",
               columnNames = {"BusNumber", "TravelDate", "SeatNumber"}))
public class BusBooking {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "BookingID")
    private Integer bookingId;

    @Column(name = "PassengerName", nullable = false, length = 100)
    private String passengerName;

    @Column(name = "BusNumber", nullable = false, length = 20)
    private String busNumber;

    @Column(name = "Source", nullable = false, length = 50)
    private String source;

    @Column(name = "Destination", nullable = false, length = 50)
    private String destination;

    @Column(name = "TravelDate", nullable = false)
    private LocalDate travelDate;

    @Column(name = "SeatNumber", nullable = false)
    private Integer seatNumber;

    @Column(name = "TicketFare", nullable = false, precision = 10, scale = 2)
    private BigDecimal ticketFare;

    @Column(name = "BookingDateTime")
    private LocalDateTime bookingDateTime;

    public BusBooking() {
    }

    public BusBooking(Integer bookingId, String passengerName, String busNumber, String source,
                      String destination, LocalDate travelDate, Integer seatNumber, BigDecimal ticketFare) {
        this.bookingId = bookingId;
        this.passengerName = passengerName;
        this.busNumber = busNumber;
        this.source = source;
        this.destination = destination;
        this.travelDate = travelDate;
        this.seatNumber = seatNumber;
        this.ticketFare = ticketFare;
    }

    public Integer getBookingId() { return bookingId; }
    public void setBookingId(Integer bookingId) { this.bookingId = bookingId; }
    public String getPassengerName() { return passengerName; }
    public void setPassengerName(String passengerName) { this.passengerName = passengerName; }
    public String getBusNumber() { return busNumber; }
    public void setBusNumber(String busNumber) { this.busNumber = busNumber; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getDestination() { return destination; }
    public void setDestination(String destination) { this.destination = destination; }
    public LocalDate getTravelDate() { return travelDate; }
    public void setTravelDate(LocalDate travelDate) { this.travelDate = travelDate; }
    public Integer getSeatNumber() { return seatNumber; }
    public void setSeatNumber(Integer seatNumber) { this.seatNumber = seatNumber; }
    public BigDecimal getTicketFare() { return ticketFare; }
    public void setTicketFare(BigDecimal ticketFare) { this.ticketFare = ticketFare; }
    public LocalDateTime getBookingDateTime() { return bookingDateTime; }
    public void setBookingDateTime(LocalDateTime bookingDateTime) { this.bookingDateTime = bookingDateTime; }
}