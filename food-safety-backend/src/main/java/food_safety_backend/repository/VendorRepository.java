package food_safety_backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import food_safety_backend.entity.Vendor;

public interface VendorRepository extends JpaRepository<Vendor, Long> {
}