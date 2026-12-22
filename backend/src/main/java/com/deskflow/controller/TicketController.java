package com.deskflow.controller;

import com.deskflow.core.TicketTriageEngine;
import com.deskflow.dto.TicketStatsDto;
import com.deskflow.model.Ticket;
import com.deskflow.model.TicketComment;
import com.deskflow.service.TicketService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tickets")
@CrossOrigin(origins = "*")
public class TicketController {

    private final TicketService service;

    public TicketController(TicketService service) {
        this.service = service;
    }

    @GetMapping
    public List<Ticket> listTickets(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Ticket.Status status,
            @RequestParam(required = false) Ticket.Priority priority,
            @RequestParam(required = false) Ticket.Category category
    ) {
        return service.findAll(search, status, priority, category);
    }

    @GetMapping("/{id}")
    public Ticket getTicket(@PathVariable Long id) {
        return service.findById(id);
    }

    @GetMapping("/stats")
    public TicketStatsDto getStats() {
        return service.getStats();
    }

    @GetMapping("/triage-preview")
    public TicketTriageEngine.TriageSuggestion previewTriage(
            @RequestParam(defaultValue = "") String title,
            @RequestParam(defaultValue = "") String description
    ) {
        return TicketTriageEngine.analyze(title, description);
    }

    @PostMapping
    public ResponseEntity<Ticket> createTicket(
            @Valid @RequestBody Ticket ticket,
            @RequestParam(defaultValue = "true") boolean autoTriage
    ) {
        Ticket created = service.create(ticket, autoTriage);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PatchMapping("/{id}")
    public Ticket updateTicket(@PathVariable Long id, @RequestBody Map<String, String> patch) {
        Ticket.Status status = patch.containsKey("status") && patch.get("status") != null
                ? Ticket.Status.valueOf(patch.get("status")) : null;
        Ticket.Priority priority = patch.containsKey("priority") && patch.get("priority") != null
                ? Ticket.Priority.valueOf(patch.get("priority")) : null;
        String assignee = patch.get("assignee");
        return service.updateStatusOrAssignee(id, status, priority, assignee);
    }

    @GetMapping("/{id}/comments")
    public List<TicketComment> getComments(@PathVariable Long id) {
        return service.getComments(id);
    }

    @PostMapping("/{id}/comments")
    public ResponseEntity<TicketComment> addComment(
            @PathVariable Long id,
            @Valid @RequestBody TicketComment comment
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.addComment(id, comment));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTicket(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping(value = "/export", produces = "text/csv")
    public ResponseEntity<String> exportCsv() {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=deskflow-tickets.csv")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(service.exportCsv());
    }
}
