package com.networkiq.repository;

import com.networkiq.model.TransferRecommendation;
import com.networkiq.model.RecommendationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface TransferRecommendationRepository extends JpaRepository<TransferRecommendation, Long> {
    List<TransferRecommendation> findByStatus(RecommendationStatus status);

    @Query("SELECT r FROM TransferRecommendation r " +
           "JOIN FETCH r.product " +
           "LEFT JOIN FETCH r.sourceStore " +
           "LEFT JOIN FETCH r.sourceWarehouse " +
           "LEFT JOIN FETCH r.destinationStore " +
           "LEFT JOIN FETCH r.destinationWarehouse " +
           "ORDER BY r.createdAt DESC")
    List<TransferRecommendation> findAllWithDetails();

    @Query("SELECT r FROM TransferRecommendation r " +
           "JOIN FETCH r.product " +
           "LEFT JOIN FETCH r.sourceStore " +
           "LEFT JOIN FETCH r.sourceWarehouse " +
           "LEFT JOIN FETCH r.destinationStore " +
           "LEFT JOIN FETCH r.destinationWarehouse " +
           "WHERE r.status = :status " +
           "ORDER BY r.createdAt DESC")
    List<TransferRecommendation> findByStatusWithDetails(@Param("status") RecommendationStatus status);

    @Query("SELECT COALESCE(SUM(r.expectedProfit), 0) FROM TransferRecommendation r WHERE r.status = 'APPROVED'")
    Double calculateApprovedSavings();

    @Query("SELECT COALESCE(SUM(r.expectedProfit), 0) FROM TransferRecommendation r WHERE r.status = 'PENDING'")
    Double calculatePendingSavings();
}
