#  Bus Ticket Booking Management System

This is a copy of `bus-travel-booking` with these frontend updates. The Java backend, database and APIs are unchanged.

| Update | Where |
|---|---|
| First letter of every word is capital (Passenger Name, Passenger Report, Search) | `static/js/app.js` -> `autoCapitalize()` |
| Choose Source + Destination -> Bus Number and Ticket Fare appear in the fields automatically | `static/js/app.js` -> `ROUTES` list + `updateRoute()` |
| Same city cannot be both Source and Destination | `syncDisabled()` |
| Seat is chosen from a visual 50-seat bus layout (Choose button / click the Seat field) | `openSeatPicker()` |
| Click any Seat Number in a table -> bus layout opens with that seat highlighted | `viewSeats()` |
| Ticket (Print / Download PNG) after booking and from the new "Ticket" button in each row | `showTicket()`, `printTicket()`, `downloadTicket()` |

To add or change a route, edit one line in the `ROUTES` array in `app.js`:
`['From City', 'To City', 'BUS-NO-forward', 'BUS-NO-return', fare]`

Note: this project uses the same port (8080) and the same database (`bus_travel_db`) as the original, so run only one of them at a time.

---

# Bus Travel Booking Management System

Spring Boot 3 (Java 17) + Spring Data JPA + MySQL, with a Bootstrap 5 / Vanilla JS dashboard served from `src/main/resources/static`.

## Folder structure
```
bus-travel-booking/
├── pom.xml
├── database/schema.sql                  (optional manual DB script)
└── src/main
    ├── java/com/busbooking
    │   ├── BusTravelBookingApplication.java
    │   ├── entity/BusBooking.java
    │   ├── dto/BusBookingDTO.java
    │   ├── repository/BusRepository.java
    │   ├── service/BusBookingService.java, BusBookingServiceImpl.java
    │   ├── controller/BusBookingController.java
    │   └── exception/ (BadRequestException, ResourceNotFoundException, GlobalExceptionHandler)
    └── resources
        ├── application.properties
        └── static/ index.html, css/style.css, js/app.js
```

## 1. MySQL setup
1. Install MySQL 8 and start the server.
2. Either run `database/schema.sql` in MySQL Workbench, or do nothing: the app creates the database `bus_travel_db` and table `BusBookings` automatically.
3. Open `src/main/resources/application.properties` and set `spring.datasource.username` and `spring.datasource.password` for your MySQL.

## 2. Run in Eclipse / Spring Tools
1. Install JDK 17+ and Eclipse (or Spring Tools 4).
2. Unzip the project. **File > Import > Maven > Existing Maven Projects**, select the `bus-travel-booking` folder, Finish. Wait for Maven to download dependencies (internet needed).
3. Right-click the project > **Maven > Update Project** (Force Update).
4. Right-click `BusTravelBookingApplication.java` > **Run As > Java Application** (or Spring Boot App).
5. Open http://localhost:8080 in your browser (internet is needed for the Bootstrap CDN).

Command line alternative: `mvn spring-boot:run`

## 3. API documentation (base URL `/api/v1/bus-bookings`)
| Operation | Method | Endpoint | Success |
|---|---|---|---|
| Add ticket | POST | `/api/v1/bus-bookings` | 201 |
| Display tickets | GET | `/api/v1/bus-bookings` | 200 |
| Get ticket by ID | GET | `/api/v1/bus-bookings/{id}` | 200 (404 if missing) |
| Update ticket | PUT | `/api/v1/bus-bookings/{id}` | 200 (400 / 404) |
| Cancel ticket | DELETE | `/api/v1/bus-bookings/{id}` | 204 (404 if missing) |
| Route report | GET | `/api/v1/bus-bookings/reports/route?source=&dest=` | 200 |
| Date report | GET | `/api/v1/bus-bookings/reports/date?travelDate=yyyy-MM-dd` | 200 |
| Passenger report | GET | `/api/v1/bus-bookings/reports/passenger?passengerName=` | 200 |

Request body (POST / PUT):
```json
{"passengerName":"Ravi Kumar","busNumber":"KA-14-5521","source":"Shivamogga","destination":"Bengaluru",
 "travelDate":"2026-12-15","seatNumber":12,"ticketFare":450.00}
```
Errors return `{"timestamp","status","error","message"}` with HTTP 400 (validation, duplicate seat, bad input) or 404.

## 4. Business rules (enforced in the service layer)
1. Source and destination must differ (case-insensitive).
2. Seat number 1 to 50.
3. Travel date today or later.
4. One seat per bus number + travel date (also a DB unique constraint). Bus numbers are stored upper-case.
5. Passenger name, bus number, source, destination, date, seat and fare are required and checked for length/format.
6. On update, a booking may keep its own seat; only other bookings conflict.
7. Messages describe every failed rule.

## 5. Testing (curl; replace dates with future dates)
```
# Create (201)
curl -i -X POST localhost:8080/api/v1/bus-bookings -H "Content-Type: application/json" -d '{"passengerName":"Ravi Kumar","busNumber":"KA-14-5521","source":"Shivamogga","destination":"Bengaluru","travelDate":"2026-12-15","seatNumber":12,"ticketFare":450}'
# Duplicate seat (400)  -> run the same command again
# Same source/destination, seat 51, past date (400 with all messages)
curl -i -X POST localhost:8080/api/v1/bus-bookings -H "Content-Type: application/json" -d '{"passengerName":"A","busNumber":"X1","source":"Goa","destination":"goa","travelDate":"2020-01-01","seatNumber":51,"ticketFare":10}'
# List / by id (200, 404)
curl localhost:8080/api/v1/bus-bookings
curl -i localhost:8080/api/v1/bus-bookings/1
curl -i localhost:8080/api/v1/bus-bookings/999
# Update keeping the same seat (200)
curl -i -X PUT localhost:8080/api/v1/bus-bookings/1 -H "Content-Type: application/json" -d '{"passengerName":"Ravi Kumar","busNumber":"KA-14-5521","source":"Shivamogga","destination":"Mysuru","travelDate":"2026-12-15","seatNumber":12,"ticketFare":500}'
# Reports
curl "localhost:8080/api/v1/bus-bookings/reports/route?source=Shivamogga&dest=Mysuru"
curl "localhost:8080/api/v1/bus-bookings/reports/date?travelDate=2026-12-15"
curl "localhost:8080/api/v1/bus-bookings/reports/passenger?passengerName=ravi%20kumar"
# Cancel (204, then 404)
curl -i -X DELETE localhost:8080/api/v1/bus-bookings/1
```

## 6. UI walkthrough
- **Dashboard**: banner ("Your Journey, Our Priority"), totals, latest bookings.
- **Book Ticket**: form with Book Ticket / Reset. Edit in the table loads the booking into this form (button becomes Update Ticket).
- **View Bookings**: search by passenger name, 5 rows per page, Edit, Cancel with confirmation dialog.
- **Reports**: Route (light blue), Date (mint), Passenger (lavender); each shows the rows returned by the backend.
- **Logout**: the project has no authentication, so this returns to the Dashboard with a message.


## OUTPUT LINK : 
https://miniprojectbusticketbooking-production.up.railway.app/

# Screenshots


# Home Page
<img width="1916" height="907" alt="output1" src="https://github.com/user-attachments/assets/38f78064-ba36-4fec-a2a4-68ffa0cb113a" />

# Booking Page
<img width="1917" height="907" alt="output2" src="https://github.com/user-attachments/assets/cc1a424f-2dbd-41ea-af2c-cc09513ad8c9" />


<img width="1917" height="910" alt="output3" src="https://github.com/user-attachments/assets/0668526a-4e34-47fe-afdd-650ce03dd793" />


<img width="1001" height="637" alt="output4" src="https://github.com/user-attachments/assets/89024460-3c0d-46b6-a2e1-9edbb82637d6" />


<img width="1917" height="912" alt="output5" src="https://github.com/user-attachments/assets/5dd59a08-7b35-4347-a458-9264667fbb96" />
