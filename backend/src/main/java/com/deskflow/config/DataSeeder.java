package com.deskflow.config;

import com.deskflow.model.Ticket;
import com.deskflow.repository.TicketRepository;
import com.deskflow.service.TicketService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class DataSeeder implements CommandLineRunner {

    private final TicketRepository ticketRepository;
    private final TicketService ticketService;

    public DataSeeder(TicketRepository ticketRepository, TicketService ticketService) {
        this.ticketRepository = ticketRepository;
        this.ticketService = ticketService;
    }

    @Override
    public void run(String... args) {
        if (ticketRepository.count() > 0) return;

        Ticket t1 = create("Production API 500 error on checkout",
                "Customers see 500 error and payment failed alert during checkout outage.",
                "Rohan Kulkarni", "rohan.k@company.com");
        Ticket saved1 = ticketService.create(t1, true);
        ticketService.updateStatusOrAssignee(saved1.getId(), Ticket.Status.IN_PROGRESS, null, "Aravind (Platform)");

        Ticket t2 = create("VPN disconnects every 10 minutes on Mac",
                "Corporate VPN network disconnects and DNS fails for remote engineering team.",
                "Priya Nair", "priya.nair@company.com");
        ticketService.create(t2, true);

        Ticket t3 = create("Locked out of SSO & MFA reset needed",
                "Account locked after password reset and OTP not arriving for login.",
                "Sneha Reddy", "sneha.reddy@company.com");
        Ticket saved3 = ticketService.create(t3, true);
        ticketService.updateStatusOrAssignee(saved3.getId(), Ticket.Status.RESOLVED, null, "IAM & Identity Team");

        Ticket t4 = create("New external monitor and USB-C dock request",
                "Requesting a 27-inch monitor and laptop dock for workstation setup.",
                "Karthik Verma", "karthik.v@company.com");
        ticketService.create(t4, true);

        Ticket t5 = create("Invoice renewal for JetBrains team license",
                "Annual subscription invoice pending billing approval before renewal date.",
                "Ananya Iyer", "ananya.iyer@company.com");
        Ticket saved5 = ticketService.create(t5, true);
        ticketService.updateStatusOrAssignee(saved5.getId(), Ticket.Status.IN_PROGRESS, null, "Finance & Licensing");
    }

    private Ticket create(String title, String description, String name, String email) {
        Ticket t = new Ticket();
        t.setTitle(title);
        t.setDescription(description);
        t.setRequesterName(name);
        t.setRequesterEmail(email);
        return t;
    }
}
