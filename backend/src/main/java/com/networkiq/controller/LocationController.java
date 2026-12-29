package com.networkiq.controller;

import com.networkiq.repository.StoreRepository;
import com.networkiq.repository.WarehouseRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/locations")
public class LocationController {

    private final StoreRepository storeRepository;
    private final WarehouseRepository warehouseRepository;

    public LocationController(StoreRepository storeRepository, WarehouseRepository warehouseRepository) {
        this.storeRepository = storeRepository;
        this.warehouseRepository = warehouseRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> getLocations() {
        List<Map<String, Object>> stores = storeRepository.findAll().stream()
                .map(s -> Map.<String, Object>of(
                        "id", s.getId(),
                        "name", s.getName(),
                        "city", s.getCity()
                ))
                .toList();
        List<Map<String, Object>> warehouses = warehouseRepository.findAll().stream()
                .map(w -> Map.<String, Object>of(
                        "id", w.getId(),
                        "name", w.getName(),
                        "city", w.getCity()
                ))
                .toList();
        return ResponseEntity.ok(Map.of(
                "stores", stores,
                "warehouses", warehouses
        ));
    }
}
