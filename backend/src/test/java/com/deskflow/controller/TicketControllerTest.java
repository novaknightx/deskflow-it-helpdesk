package com.deskflow.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class TicketControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void shouldListSeededTicketsAndStats() throws Exception {
        mockMvc.perform(get("/api/tickets"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(org.hamcrest.Matchers.greaterThanOrEqualTo(5)));

        mockMvc.perform(get("/api/tickets/stats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalTickets").value(org.hamcrest.Matchers.greaterThanOrEqualTo(5)));
    }

    @Test
    void shouldAutoTriageNewTicketOnCreate() throws Exception {
        String payload = """
                {
                  "title": "Office WiFi and VPN disconnect",
                  "description": "Corporate network proxy fails urgently",
                  "requesterName": "Aravind",
                  "requesterEmail": "aravind@company.com"
                }
                """;

        mockMvc.perform(post("/api/tickets")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.category").value("NETWORK"))
                .andExpect(jsonPath("$.ticketKey").isNotEmpty());
    }
}
