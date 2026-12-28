package com.networkiq.repository;

import com.networkiq.model.Transfer;
import com.networkiq.model.TransferStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface TransferRepository extends JpaRepository<Transfer, Long> {
    List<Transfer> findByStatus(TransferStatus status);

    @Query("SELECT t FROM Transfer t " +
           "JOIN FETCH t.product " +
           "LEFT JOIN FETCH t.recommendation " +
           "LEFT JOIN FETCH t.sourceStore " +
           "LEFT JOIN FETCH t.sourceWarehouse " +
           "LEFT JOIN FETCH t.destinationStore " +
           "LEFT JOIN FETCH t.destinationWarehouse " +
           "LEFT JOIN FETCH t.approvedBy " +
           "ORDER BY t.createdAt DESC")
    List<Transfer> findAllWithDetails();

    @Query("SELECT t FROM Transfer t " +
           "JOIN FETCH t.product " +
           "LEFT JOIN FETCH t.recommendation " +
           "LEFT JOIN FETCH t.sourceStore " +
           "LEFT JOIN FETCH t.sourceWarehouse " +
           "LEFT JOIN FETCH t.destinationStore " +
           "LEFT JOIN FETCH t.destinationWarehouse " +
           "LEFT JOIN FETCH t.approvedBy " +
           "WHERE t.status = :status " +
           "ORDER BY t.createdAt DESC")
    List<Transfer> findByStatusWithDetails(@Param("status") TransferStatus status);
}
