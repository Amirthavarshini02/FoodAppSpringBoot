package com.foodapp.controller;

import com.foodapp.dto.FoodItemRequest;
import com.foodapp.entity.FoodItem;
import com.foodapp.service.FoodItemService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST endpoints for viewing and managing food items.
 */
@RestController
@RequestMapping("/api/foods")
public class FoodItemController {

    private final FoodItemService foodItemService;

    public FoodItemController(FoodItemService foodItemService) {
        this.foodItemService = foodItemService;
    }

    // Public: Display all food items (optionally filtered by category query parameter)
    @GetMapping
    public ResponseEntity<List<FoodItem>> getAllFoodItems(
            @RequestParam(required = false) String category) {
        return ResponseEntity.ok(foodItemService.getAllFoodItems(category));
    }

    // Public: Get a single food item by ID
    @GetMapping("/{id}")
    public ResponseEntity<FoodItem> getFoodItemById(@PathVariable Long id) {
        return ResponseEntity.ok(foodItemService.getFoodItemById(id));
    }

    // ADMIN only: Add a new food item
    @PostMapping
    public ResponseEntity<FoodItem> createFoodItem(@Valid @RequestBody FoodItemRequest request) {
        FoodItem created = foodItemService.createFoodItem(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // ADMIN only: Update an existing food item
    @PutMapping("/{id}")
    public ResponseEntity<FoodItem> updateFoodItem(
            @PathVariable Long id,
            @Valid @RequestBody FoodItemRequest request) {
        return ResponseEntity.ok(foodItemService.updateFoodItem(id, request));
    }

    // ADMIN only: Delete a food item
    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteFoodItem(@PathVariable Long id) {
        foodItemService.deleteFoodItem(id);
        return ResponseEntity.ok(Map.of("message", "Food item deleted successfully"));
    }
}
