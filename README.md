# Food Ordering Application (Spring Boot + JWT + MySQL + Bootstrap)

A simple, beginner-friendly Food Ordering Application built to demonstrate **Spring Boot, Spring Security, JWT Authentication, REST API mappings, and JPA/MySQL CRUD operations**.

## Project Structure

- `entity/` — `User`, `FoodItem`, `Order`, `OrderItem`, `Role`, `OrderStatus`
- `repository/` — Spring Data JPA interfaces (`UserRepository`, `FoodItemRepository`, `OrderRepository`, `OrderItemRepository`)
- `security/` — `SecurityConfig` (`SecurityFilterChain`), `JwtUtil`, `JwtAuthenticationFilter`, `CustomUserDetailsService`
- `service/` — `AuthService`, `FoodItemService`, `OrderService`
- `controller/` — `AuthController`, `FoodItemController`, `OrderController`
- `dto/` — Request/response validation DTOs
- `exception/` — Custom exceptions and `GlobalExceptionHandler`
- `config/` — `DataInitializer` (seeds sample food items + demo accounts)
- `resources/static/` — Bootstrap frontend (`index.html`, `css/style.css`, `js/app.js`)

## Step-by-Step Setup & Run Instructions

### 1. Prerequisites
- **Java 21+**
- **Maven 3.8+**
- **MySQL Server 8.0+** (optional — the `h2` profile is active by default for instant local testing)

### 2. Database Mode (H2 by Default / MySQL Optional)
By default, `src/main/resources/application.properties` uses `spring.profiles.active=h2` so you can run the app immediately without configuring MySQL.

To switch to **MySQL**:
1. Update your MySQL username and password in `src/main/resources/application-mysql.properties`:
   ```properties
   spring.datasource.url=jdbc:mysql://localhost:3306/food_ordering_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
   spring.datasource.username=root
   spring.datasource.password=root
   ```
2. Change `spring.profiles.active=h2` to `spring.profiles.active=mysql` in `src/main/resources/application.properties`.

### 3. Build and Run the Application
Using the included Maven Wrapper (recommended, no separate Maven install needed):
```powershell
.\mvnw.cmd spring-boot:run
```
Or if Maven is installed globally:
```bash
mvn spring-boot:run
```
Or build a runnable JAR:
```powershell
.\mvnw.cmd clean package
java -jar target/food-ordering-app-1.0.0.jar
```

### 4. Open the Application
Open your browser at:
`http://localhost:8080`

On first startup, `DataInitializer` automatically seeds 8 sample food items and two demo accounts:
- **Customer (`USER`)**: `user@foodapp.com` / `user123`
- **Admin (`ADMIN`)**: `admin@foodapp.com` / `admin123`

## REST API Endpoints

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a new user (`name`, `email`, `password`)
- `POST /api/auth/login` — Login and receive a JWT token

### Food Management (`/api/foods`)
- `GET /api/foods` — Get all food items (optional `?category=Pizza`)
- `GET /api/foods/{id}` — Get a food item by ID
- `POST /api/foods` — Add food item (**ADMIN** only)
- `PUT /api/foods/{id}` — Update food item (**ADMIN** only)
- `DELETE /api/foods/{id}` — Delete food item (**ADMIN** only)

### Order Management (`/api/orders`)
- `POST /api/orders` — Place a new order (**Authenticated**)
- `GET /api/orders/my` — View current user's order history (**Authenticated**)
- `PUT /api/orders/{id}/cancel` — Cancel a `PENDING` order (**Authenticated owner / ADMIN**)
- `GET /api/orders` — View all orders (**ADMIN** only)
- `PUT /api/orders/{id}/status?status=PREPARING` — Update order status: `PENDING`, `PREPARING`, `DELIVERED` (**ADMIN** only)
