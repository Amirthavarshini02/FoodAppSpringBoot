package com.foodapp;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.foodapp.dto.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class FoodOrderingApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String loginAndGetToken(String email, String password) throws Exception {
        LoginRequest login = new LoginRequest(email, password);
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(login)))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    @Test
    void publicMenuAndCategoryFilterWork() throws Exception {
        mockMvc.perform(get("/api/foods"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(8))));

        mockMvc.perform(get("/api/foods").param("category", "Pizza"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(2))))
                .andExpect(jsonPath("$[0].category", is("Pizza")));
    }

    @Test
    void registerLoginAndOrderLifecycleWorks() throws Exception {
        // 1. Register a new customer
        RegisterRequest register = new RegisterRequest("Alice", "alice@example.com", "secret123");
        MvcResult regResult = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(register)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role", is("USER")))
                .andExpect(jsonPath("$.token", not(emptyString())))
                .andReturn();

        String userToken = objectMapper.readTree(regResult.getResponse().getContentAsString())
                .get("token").asText();

        // 2. Unauthenticated order placement must fail with 401
        OrderRequest orderRequest = new OrderRequest(List.of(new OrderItemRequest(1L, 2)));
        mockMvc.perform(post("/api/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(orderRequest)))
                .andExpect(status().isUnauthorized());

        // 3. Authenticated USER can place an order
        MvcResult orderResult = mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(orderRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status", is("PENDING")))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andReturn();

        long orderId = objectMapper.readTree(orderResult.getResponse().getContentAsString())
                .get("id").asLong();

        // 4. USER can view their order history
        mockMvc.perform(get("/api/orders/my")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id", is((int) orderId)));

        // 5. USER cannot access ADMIN endpoints (403 Forbidden)
        mockMvc.perform(get("/api/orders")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());

        // 6. USER can cancel their PENDING order
        mockMvc.perform(put("/api/orders/" + orderId + "/cancel")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("CANCELLED")));
    }

    @Test
    void adminCanManageFoodItemsAndOrderStatuses() throws Exception {
        String adminToken = loginAndGetToken("admin@foodapp.com", "admin123");
        String userToken = loginAndGetToken("user@foodapp.com", "user123");

        // Regular USER cannot add food items
        FoodItemRequest newFood = new FoodItemRequest("Taco", "Spicy beef taco", new BigDecimal("5.99"), "Mexican");
        mockMvc.perform(post("/api/foods")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(newFood)))
                .andExpect(status().isForbidden());

        // ADMIN can create, update, and delete food items
        MvcResult createFoodResult = mockMvc.perform(post("/api/foods")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(newFood)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name", is("Taco")))
                .andReturn();

        long foodId = objectMapper.readTree(createFoodResult.getResponse().getContentAsString())
                .get("id").asLong();

        FoodItemRequest updateFood = new FoodItemRequest("Grilled Taco", "Grilled beef taco", new BigDecimal("6.49"), "Mexican");
        mockMvc.perform(put("/api/foods/" + foodId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateFood)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name", is("Grilled Taco")));

        mockMvc.perform(delete("/api/foods/" + foodId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // USER places an order and ADMIN updates status to PREPARING and DELIVERED
        OrderRequest orderReq = new OrderRequest(List.of(new OrderItemRequest(1L, 1)));
        MvcResult orderResult = mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(orderReq)))
                .andExpect(status().isCreated())
                .andReturn();

        long orderId = objectMapper.readTree(orderResult.getResponse().getContentAsString())
                .get("id").asLong();

        mockMvc.perform(get("/api/orders")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(1))));

        mockMvc.perform(put("/api/orders/" + orderId + "/status")
                        .param("status", "PREPARING")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("PREPARING")));

        mockMvc.perform(put("/api/orders/" + orderId + "/status")
                        .param("status", "DELIVERED")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("DELIVERED")));
    }
}
