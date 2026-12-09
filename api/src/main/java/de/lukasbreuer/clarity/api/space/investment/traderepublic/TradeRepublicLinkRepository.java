package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import de.lukasbreuer.clarity.api.database.DatabaseRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface TradeRepublicLinkRepository
  extends DatabaseRepository<TradeRepublicLink, UUID> {
}
