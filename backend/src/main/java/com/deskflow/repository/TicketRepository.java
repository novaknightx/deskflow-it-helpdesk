package com.deskflow.repository;

import com.deskflow.model.Ticket;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface TicketRepository extends JpaRepository<Ticket, Long> {
    Optional<Ticket> findByTicketKeyIgnoreCase(String ticketKey);
}
