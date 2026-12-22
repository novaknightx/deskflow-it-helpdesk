package com.deskflow.core;

import com.deskflow.model.Ticket;
import java.util.*;

/**
 * Pure Core Java Smart Triage Engine.
 * Analyzes ticket title & description using keyword dictionaries to recommend
 * Category, Priority, Assignee team, and SLA response hours.
 */
public final class TicketTriageEngine {

    private static final Map<Ticket.Category, Set<String>> CATEGORY_KEYWORDS = Map.of(
            Ticket.Category.ACCESS, Set.of("password", "login", "locked", "access", "sso", "mfa", "permission", "account", "otp"),
            Ticket.Category.NETWORK, Set.of("vpn", "wifi", "internet", "network", "dns", "firewall", "slow", "disconnect", "proxy"),
            Ticket.Category.HARDWARE, Set.of("laptop", "monitor", "keyboard", "mouse", "battery", "printer", "screen", "dock", "charger"),
            Ticket.Category.BILLING, Set.of("invoice", "payment", "refund", "billing", "subscription", "license", "renewal", "charge"),
            Ticket.Category.SOFTWARE_BUG, Set.of("crash", "error", "500", "bug", "exception", "fail", "broken", "freeze", "outage", "down")
    );

    private static final Set<String> CRITICAL_KEYWORDS = Set.of(
            "production down", "outage", "security breach", "all users", "cannot login", "payment failed", "urgent", "blocked", "500"
    );

    private static final Set<String> HIGH_KEYWORDS = Set.of(
            "crash", "locked", "vpn", "deadline", "broken", "asap", "error", "failed"
    );

    private TicketTriageEngine() {}

    public record TriageSuggestion(
            Ticket.Category category,
            Ticket.Priority priority,
            int slaHours,
            String suggestedTeam,
            String reason
    ) {}

    public static TriageSuggestion analyze(String title, String description) {
        String text = ((title == null ? "" : title) + " " + (description == null ? "" : description)).toLowerCase();

        Ticket.Category bestCategory = Ticket.Category.GENERAL;
        int bestScore = 0;
        List<String> matchedTerms = new ArrayList<>();

        for (Map.Entry<Ticket.Category, Set<String>> entry : CATEGORY_KEYWORDS.entrySet()) {
            int score = 0;
            List<String> hits = new ArrayList<>();
            for (String kw : entry.getValue()) {
                if (text.contains(kw)) {
                    score++;
                    hits.add(kw);
                }
            }
            if (score > bestScore) {
                bestScore = score;
                bestCategory = entry.getKey();
                matchedTerms = hits;
            }
        }

        Ticket.Priority priority = Ticket.Priority.MEDIUM;
        if (CRITICAL_KEYWORDS.stream().anyMatch(text::contains)) {
            priority = Ticket.Priority.CRITICAL;
        } else if (HIGH_KEYWORDS.stream().anyMatch(text::contains)) {
            priority = Ticket.Priority.HIGH;
        } else if (text.contains("question") || text.contains("request") || text.contains("new monitor")) {
            priority = Ticket.Priority.LOW;
        }

        int slaHours = switch (priority) {
            case CRITICAL -> 4;
            case HIGH -> 8;
            case MEDIUM -> 24;
            case LOW -> 48;
        };

        String team = switch (bestCategory) {
            case ACCESS -> "IAM & Identity Team";
            case NETWORK -> "NetOps Engineering";
            case HARDWARE -> "IT Asset Desk";
            case BILLING -> "Finance & Licensing";
            case SOFTWARE_BUG -> "Platform Engineering";
            case GENERAL -> "L1 Service Desk";
        };

        String reason = matchedTerms.isEmpty()
                ? "Default L1 triage applied"
                : "Matched keywords: " + String.join(", ", matchedTerms);

        return new TriageSuggestion(bestCategory, priority, slaHours, team, reason);
    }
}
