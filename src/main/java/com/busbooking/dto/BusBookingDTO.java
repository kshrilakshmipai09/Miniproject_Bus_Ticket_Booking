package com.busbooking.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class BusBookingDTO {

    private Integer bookingId;
    private String passengerName;
    private String busNumber;
    private String source;
    private String destination;
    private LocalDate travelDate;
    private Integer seatNumber;
    private BigDecimal ticketFare;
    private LocalDateTime bookingDateTime;
    
    public BusBookingDTO() {
    }

    public BusBookingDTO(Integer bookingId, String passengerName, String busNumber, String source,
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
