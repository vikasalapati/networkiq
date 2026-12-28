package com.networkiq.repository;

import com.networkiq.model.Inventory;
import com.networkiq.model.Product;
import com.networkiq.model.Store;
import com.networkiq.model.Warehouse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface InventoryRepository extends JpaRepository<Inventory, Long> {
    Optional<Inventory> findByStoreAndProduct(Store store, Product product);
    Optional<Inventory> findByWarehouseAndProduct(Warehouse warehouse, Product product);
    List<Inventory> findByStoreId(Long storeId);
    List<Inventory> findByWarehouseId(Long warehouseId);
    List<Inventory> findByProductSku(String sku);

    @Query("SELECT i FROM Inventory i " +
           "JOIN FETCH i.product " +
           "LEFT JOIN FETCH i.store " +
           "LEFT JOIN FETCH i.warehouse")
    List<Inventory> findAllWithDetails();

    @Query("SELECT i FROM Inventory i " +
           "JOIN FETCH i.product " +
           "LEFT JOIN FETCH i.store " +
           "LEFT JOIN FETCH i.warehouse " +
           "WHERE i.id = :id")
    Optional<Inventory> findByIdWithDetails(@Param("id") Long id);

    @Query("SELECT i FROM Inventory i " +
           "JOIN FETCH i.product " +
           "LEFT JOIN FETCH i.store " +
           "LEFT JOIN FETCH i.warehouse " +
           "WHERE i.store.id = :storeId")
    List<Inventory> findByStoreIdWithDetails(@Param("storeId") Long storeId);

    @Query("SELECT i FROM Inventory i " +
           "JOIN FETCH i.product " +
           "LEFT JOIN FETCH i.store " +
           "LEFT JOIN FETCH i.warehouse " +
           "WHERE i.warehouse.id = :warehouseId")
    List<Inventory> findByWarehouseIdWithDetails(@Param("warehouseId") Long warehouseId);

    @Query("SELECT i FROM Inventory i " +
           "JOIN FETCH i.product p " +
           "LEFT JOIN FETCH i.store " +
           "LEFT JOIN FETCH i.warehouse " +
           "WHERE p.sku = :sku")
    List<Inventory> findByProductSkuWithDetails(@Param("sku") String sku);

    @Query("SELECT i FROM Inventory i " +
           "JOIN FETCH i.product p " +
           "LEFT JOIN FETCH i.store s " +
           "LEFT JOIN FETCH i.warehouse w WHERE " +
           "(:sku = '' OR LOWER(p.sku) LIKE LOWER(CONCAT('%', :sku, '%'))) AND " +
           "(:productName = '' OR LOWER(p.name) LIKE LOWER(CONCAT('%', :productName, '%'))) AND " +
           "(:storeName = '' OR (s IS NOT NULL AND LOWER(s.name) LIKE LOWER(CONCAT('%', :storeName, '%')))) AND " +
           "(:warehouseName = '' OR (w IS NOT NULL AND LOWER(w.name) LIKE LOWER(CONCAT('%', :warehouseName, '%'))))")
    List<Inventory> searchInventory(@Param("sku") String sku,
                                    @Param("productName") String productName,
                                    @Param("storeName") String storeName,
                                    @Param("warehouseName") String warehouseName);

    @Query("SELECT i.store.id, COALESCE(SUM(i.stockQuantity), 0) FROM Inventory i WHERE i.store IS NOT NULL GROUP BY i.store.id")
    List<Object[]> sumStockGroupedByStore();

    @Query("SELECT i.warehouse.id, COALESCE(SUM(i.stockQuantity), 0) FROM Inventory i WHERE i.warehouse IS NOT NULL GROUP BY i.warehouse.id")
    List<Object[]> sumStockGroupedByWarehouse();

    @Query("SELECT COALESCE(SUM(i.stockQuantity * i.product.price), 0) FROM Inventory i")
    Double calculateTotalInventoryValue();

    @Query("SELECT COALESCE(SUM(i.stockQuantity), 0) FROM Inventory i")
    Integer calculateTotalCurrentStock();

    @Query("SELECT COUNT(DISTINCT i.product.id) FROM Inventory i")
    Long countDistinctSkus();
}
