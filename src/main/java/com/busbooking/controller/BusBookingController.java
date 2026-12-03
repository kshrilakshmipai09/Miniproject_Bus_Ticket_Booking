package com.busbooking.controller;

import com.busbooking.dto.BusBookingDTO;
import com.busbooking.service.BusBookingService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/bus-bookings")
public class BusBookingController {

    private final BusBookingService service;

    public BusBookingController(BusBookingService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<BusBookingDTO> addTicket(@RequestBody BusBookingDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.addTicket(dto));
    }

    @GetMapping
    public ResponseEntity<List<BusBookingDTO>> getAllTickets() {
        return ResponseEntity.ok(service.getAllTickets());
    }

    @GetMapping("/{id}")
    public ResponseEntity<BusBookingDTO> getTicketById(@PathVariable Integer id) {
        return ResponseEntity.ok(service.getTicketById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<BusBookingDTO> updateTicket(@PathVariable Integer id, @RequestBody BusBookingDTO dto) {
        return ResponseEntity.ok(service.updateTicket(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cancelTicket(@PathVariable Integer id) {
        service.cancelTicket(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/reports/route")
    public ResponseEntity<List<BusBookingDTO>> routeReport(@RequestParam("source") String source,
                                                           @RequestParam("dest") String dest) {
        return ResponseEntity.ok(service.getRouteReport(source, dest));
    }

    @GetMapping("/reports/date")
    public ResponseEntity<List<BusBookingDTO>> dateReport(
            @RequestParam("travelDate") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate travelDate) {
        return ResponseEntity.ok(service.getDateReport(travelDate));
    }

    @GetMapping("/reports/passenger")
    public ResponseEntity<List<BusBookingDTO>> passengerReport(@RequestParam("passengerName") String passengerName) {
        return ResponseEntity.ok(service.getPassengerReport(passengerName));
    }
}
