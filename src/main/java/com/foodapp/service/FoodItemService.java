package com.foodapp.service;

import com.foodapp.dto.FoodItemRequest;
import com.foodapp.entity.FoodItem;
import com.foodapp.exception.BadRequestException;
import com.foodapp.exception.ResourceNotFoundException;
import com.foodapp.repository.FoodItemRepository;
import com.foodapp.repository.OrderItemRepository;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Business logic for managing menu food items.
 */
@Service
public class FoodItemService {

    private final FoodItemRepository foodItemRepository;
    private final OrderItemRepository orderItemRepository;

    public FoodItemService(FoodItemRepository foodItemRepository, OrderItemRepository orderItemRepository) {
        this.foodItemRepository = foodItemRepository;
        this.orderItemRepository = orderItemRepository;
    }

    public List<FoodItem> getAllFoodItems(String category) {
        if (category != null && !category.isBlank()) {
            return foodItemRepository.findByCategoryIgnoreCase(category.trim());
        }
        return foodItemRepository.findAll();
    }

    public FoodItem getFoodItemById(Long id) {
        return foodItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Food item not found with id: " + id));
    }

    public FoodItem createFoodItem(FoodItemRequest request) {
        String category = request.getCategory().trim();
        FoodItem foodItem = new FoodItem(
                request.getName().trim(),
                request.getDescription(),
                request.getPrice(),
                category,
                resolveImageUrl(request.getImageUrl(), category)
        );
        return foodItemRepository.save(foodItem);
    }

    public FoodItem updateFoodItem(Long id, FoodItemRequest request) {
        FoodItem existing = getFoodItemById(id);
        String category = request.getCategory().trim();
        existing.setName(request.getName().trim());
        existing.setDescription(request.getDescription());
        existing.setPrice(request.getPrice());
        existing.setCategory(category);
        existing.setImageUrl(resolveImageUrl(request.getImageUrl(), category));
        return foodItemRepository.save(existing);
    }

    private String resolveImageUrl(String providedUrl, String category) {
        if (providedUrl != null && !providedUrl.isBlank()) {
            return providedUrl.trim();
        }
        String normalized = category.toLowerCase();
        return switch (normalized) {
            case "pizza" -> "/images/margherita-pizza.jpg";
            case "burgers", "burger" -> "/images/cheeseburger.jpg";
            case "pasta" -> "/images/pasta.jpg";
            case "salads", "salad" -> "/images/salad.jpg";
            case "desserts", "dessert" -> "/images/dessert.jpg";
            case "drinks", "drink" -> "/images/mango-smoothie.jpg";
            case "asian" -> "/images/asian-bowl.jpg";
            default -> "/images/hero-platter.jpg";
        };
    }

    public void deleteFoodItem(Long id) {
        FoodItem existing = getFoodItemById(id);
        if (orderItemRepository.existsByFoodItemId(id)) {
            throw new BadRequestException("Cannot delete this food item because it is referenced in existing orders");
        }
        foodItemRepository.delete(existing);
    }
}
