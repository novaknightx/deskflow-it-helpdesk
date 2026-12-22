package com.deskflow.service;

import com.deskflow.core.TicketTriageEngine;
import com.deskflow.dto.TicketStatsDto;
import com.deskflow.exception.ResourceNotFoundException;
import com.deskflow.model.Ticket;
import com.deskflow.model.TicketComment;
import com.deskflow.repository.TicketCommentRepository;
import com.deskflow.repository.TicketRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class TicketService {

    private final TicketRepository ticketRepository;
    private final TicketCommentRepository commentRepository;

    public TicketService(TicketRepository ticketRepository, TicketCommentRepository commentRepository) {
        this.ticketRepository = ticketRepository;
        this.commentRepository = commentRepository;
    }

    public List<Ticket> findAll(String search, Ticket.Status status, Ticket.Priority priority, Ticket.Category category) {
        return ticketRepository.findAll().stream()
                .filter(t -> status == null || t.getStatus() == status)
                .filter(t -> priority == null || t.getPriority() == priority)
                .filter(t -> category == null || t.getCategory() == category)
                .filter(t -> {
                    if (search == null || search.isBlank()) return true;
                    String q = search.toLowerCase();
                    return t.getTitle().toLowerCase().contains(q)
                            || t.getTicketKey().toLowerCase().contains(q)
                            || t.getRequesterName().toLowerCase().contains(q)
                            || t.getAssignee().toLowerCase().contains(q);
                })
                .sorted(Comparator.comparing(Ticket::getId).reversed())
                .collect(Collectors.toList());
    }

    public Ticket findById(Long id) {
        return ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found with ID: " + id));
    }

    public Ticket create(Ticket ticket, boolean autoTriage) {
        TicketTriageEngine.TriageSuggestion suggestion =
                TicketTriageEngine.analyze(ticket.getTitle(), ticket.getDescription());

        if (autoTriage) {
            ticket.setCategory(suggestion.category());
            ticket.setPriority(suggestion.priority());
            ticket.setAssignee(suggestion.suggestedTeam());
            ticket.setTriageReason(suggestion.reason());
        } else {
            if (ticket.getAssignee() == null || ticket.getAssignee().isBlank()) {
                ticket.setAssignee(suggestion.suggestedTeam());
            }
            ticket.setTriageReason("Manual classification");
        }

        int slaHours = switch (ticket.getPriority()) {
            case CRITICAL -> 4;
            case HIGH -> 8;
            case MEDIUM -> 24;
            case LOW -> 48;
        };

        ticket.setTicketKey(generateNextKey());
        ticket.setStatus(Ticket.Status.OPEN);
        ticket.setCreatedAt(LocalDateTime.now());
        ticket.setUpdatedAt(LocalDateTime.now());
        ticket.setSlaDueAt(LocalDateTime.now().plusHours(slaHours));

        Ticket saved = ticketRepository.save(ticket);
        commentRepository.save(new TicketComment(
                saved.getId(),
                "DeskFlow Auto-Triage",
                String.format("Ticket routed to %s (%s priority, %dh SLA). %s.",
                        saved.getAssignee(), saved.getPriority(), slaHours, saved.getTriageReason())
        ));
        return saved;
    }

    public Ticket updateStatusOrAssignee(Long id, Ticket.Status status, Ticket.Priority priority, String assignee) {
        Ticket existing = findById(id);
        if (status != null) existing.setStatus(status);
        if (priority != null) existing.setPriority(priority);
        if (assignee != null && !assignee.isBlank()) existing.setAssignee(assignee);
        existing.setUpdatedAt(LocalDateTime.now());
        return ticketRepository.save(existing);
    }

    public List<TicketComment> getComments(Long ticketId) {
        findById(ticketId);
        return commentRepository.findByTicketIdOrderByCreatedAtAsc(ticketId);
    }

    public TicketComment addComment(Long ticketId, TicketComment comment) {
        Ticket ticket = findById(ticketId);
        comment.setTicketId(ticketId);
        comment.setCreatedAt(LocalDateTime.now());
        ticket.setUpdatedAt(LocalDateTime.now());
        ticketRepository.save(ticket);
        return commentRepository.save(comment);
    }

    public void delete(Long id) {
        Ticket existing = findById(id);
        ticketRepository.delete(existing);
    }

    public TicketStatsDto getStats() {
        List<Ticket> all = ticketRepository.findAll();
        LocalDateTime now = LocalDateTime.now();

        long open = all.stream().filter(t -> t.getStatus() == Ticket.Status.OPEN).count();
        long inProgress = all.stream().filter(t -> t.getStatus() == Ticket.Status.IN_PROGRESS).count();
        long resolved = all.stream().filter(t -> t.getStatus() == Ticket.Status.RESOLVED || t.getStatus() == Ticket.Status.CLOSED).count();
        long urgent = all.stream().filter(t ->
                (t.getPriority() == Ticket.Priority.HIGH || t.getPriority() == Ticket.Priority.CRITICAL)
                        && t.getStatus() != Ticket.Status.RESOLVED && t.getStatus() != Ticket.Status.CLOSED
        ).count();
        long slaBreached = all.stream().filter(t ->
                t.getStatus() != Ticket.Status.RESOLVED && t.getStatus() != Ticket.Status.CLOSED
                        && t.getSlaDueAt().isBefore(now)
        ).count();

        Map<String, Long> byCategory = new LinkedHashMap<>();
        for (Ticket t : all) {
            byCategory.merge(t.getCategory().name(), 1L, Long::sum);
        }

        List<TicketStatsDto.CategoryCount> counts = byCategory.entrySet().stream()
                .map(e -> new TicketStatsDto.CategoryCount(e.getKey(), e.getValue()))
                .sorted(Comparator.comparingLong(TicketStatsDto.CategoryCount::count).reversed())
                .toList();

        return new TicketStatsDto(all.size(), open, inProgress, resolved, urgent, slaBreached, counts);
    }

    public String exportCsv() {
        List<Ticket> all = ticketRepository.findAll();
        StringBuilder sb = new StringBuilder();
        sb.append("TicketKey,Title,Category,Priority,Status,Requester,Assignee,SlaDueAt\n");
        for (Ticket t : all) {
            sb.append(String.format("%s,\"%s\",%s,%s,%s,\"%s\",\"%s\",%s%n",
                    t.getTicketKey(),
                    t.getTitle().replace("\"", "'"),
                    t.getCategory(),
                    t.getPriority(),
                    t.getStatus(),
                    t.getRequesterName(),
                    t.getAssignee(),
                    t.getSlaDueAt()));
        }
        return sb.toString();
    }

    private String generateNextKey() {
        long num = ticketRepository.count() + 1001;
        String key = "DF-" + num;
        while (ticketRepository.findByTicketKeyIgnoreCase(key).isPresent()) {
            num++;
            key = "DF-" + num;
        }
        return key;
    }
}
