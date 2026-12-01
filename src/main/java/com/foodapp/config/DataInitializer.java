package com.foodapp.config;

import com.foodapp.entity.FoodItem;
import com.foodapp.entity.Role;
import com.foodapp.entity.User;
import com.foodapp.repository.FoodItemRepository;
import com.foodapp.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

/**
 * Seeds sample users (Admin & Customer) and sample food items on startup if tables are empty.
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final FoodItemRepository foodItemRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(
            UserRepository userRepository,
            FoodItemRepository foodItemRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.foodItemRepository = foodItemRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        seedUsers();
        seedFoodItems();
    }

    private void seedUsers() {
        if (!userRepository.existsByEmail("admin@foodapp.com")) {
            User admin = new User(
                    "Admin User",
                    "admin@foodapp.com",
                    passwordEncoder.encode("admin123"),
                    Role.ADMIN
            );
            userRepository.save(admin);
        }

        if (!userRepository.existsByEmail("user@foodapp.com")) {
            User customer = new User(
                    "John Doe",
                    "user@foodapp.com",
                    passwordEncoder.encode("user123"),
                    Role.USER
            );
            userRepository.save(customer);
        }
    }

    private void seedFoodItems() {
        if (foodItemRepository.count() == 0) {
            List<FoodItem> sampleFoods = List.of(
                    new FoodItem("Margherita Pizza", "Classic stone-baked pizza with fresh mozzarella and basil.", new BigDecimal("249.00"), "Pizza", "/images/margherita-pizza.jpg"),
                    new FoodItem("Pepperoni Pizza", "Crispy crust topped with tomato sauce, mozzarella, and pepperoni.", new BigDecimal("349.00"), "Pizza", "/images/pepperoni-pizza.jpg"),
                    new FoodItem("Classic Cheeseburger", "Grilled patty with cheddar cheese, lettuce, tomato, and house sauce.", new BigDecimal("179.00"), "Burgers", "/images/cheeseburger.jpg"),
                    new FoodItem("Crispy Chicken Burger", "Golden fried chicken breast with pickles and garlic mayo.", new BigDecimal("199.00"), "Burgers", "/images/chicken-burger.jpg"),
                    new FoodItem("Creamy Alfredo Pasta", "Fettuccine tossed in rich parmesan cream sauce with herbs.", new BigDecimal("269.00"), "Pasta", "/images/pasta.jpg"),
                    new FoodItem("Caesar Salad", "Crisp romaine lettuce, parmesan shavings, croutons, and Caesar dressing.", new BigDecimal("189.00"), "Salads", "/images/salad.jpg"),
                    new FoodItem("Chocolate Lava Cake", "Warm chocolate cake with a molten fudge center and berries.", new BigDecimal("149.00"), "Desserts", "/images/dessert.jpg"),
                    new FoodItem("Fresh Mango Smoothie", "Chilled blended Alphonso mango with yogurt and honey.", new BigDecimal("119.00"), "Drinks", "/images/mango-smoothie.jpg"),
                    new FoodItem("Butter Chicken Bowl", "Slow-simmered creamy butter chicken served with fragrant rice and naan.", new BigDecimal("299.00"), "Asian", "/images/asian-bowl.jpg"),
                    new FoodItem("Tandoori Grill Platter", "Smoky assorted kebabs, roasted potatoes, flatbread, and chutney.", new BigDecimal("449.00"), "Grilled", "/images/hero-platter.jpg")
            );
            foodItemRepository.saveAll(sampleFoods);
        }
    }
}
