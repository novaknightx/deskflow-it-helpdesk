package com.deskflow.dto;

import java.util.List;

public record TicketStatsDto(
        long totalTickets,
        long openTickets,
        long inProgressTickets,
        long resolvedOrClosedTickets,
        long highOrCriticalTickets,
        long slaBreachedTickets,
        List<CategoryCount> categoryCounts
) {
    public record CategoryCount(String category, long count) {}
}
