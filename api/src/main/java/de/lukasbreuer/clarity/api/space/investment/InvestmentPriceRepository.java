package de.lukasbreuer.clarity.api.space.investment;

import de.lukasbreuer.clarity.api.database.DatabaseRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

@Repository
public interface InvestmentPriceRepository
  extends DatabaseRepository<InvestmentPrice, UUID> {
  @Async
  CompletableFuture<List<InvestmentPrice>> findByPositionIdInOrderByDate(
    Collection<UUID> positionIds);

  @Async
  CompletableFuture<Optional<InvestmentPrice>> findByPositionIdAndDate(
    UUID positionId, LocalDate date);

  @Modifying
  @Transactional
  @Query("delete from InvestmentPrice price " +
    "where price.positionId = :positionId")
  void deleteByPositionId(@Param("positionId") UUID positionId);
}