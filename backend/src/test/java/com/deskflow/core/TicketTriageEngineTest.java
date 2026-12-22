package com.deskflow.core;

import com.deskflow.model.Ticket;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class TicketTriageEngineTest {

    @Test
    void detectsCriticalSoftwareOutage() {
        TicketTriageEngine.TriageSuggestion result = TicketTriageEngine.analyze(
                "Production down with 500 error",
                "Checkout crash impacting all users"
        );
        assertEquals(Ticket.Category.SOFTWARE_BUG, result.category());
        assertEquals(Ticket.Priority.CRITICAL, result.priority());
        assertEquals(4, result.slaHours());
        assertEquals("Platform Engineering", result.suggestedTeam());
    }

    @Test
    void detectsAccessAndIamIssue() {
        TicketTriageEngine.TriageSuggestion result = TicketTriageEngine.analyze(
                "SSO password locked",
                "Cannot login and MFA OTP is not arriving"
        );
        assertEquals(Ticket.Category.ACCESS, result.category());
        assertEquals("IAM & Identity Team", result.suggestedTeam());
    }
}
