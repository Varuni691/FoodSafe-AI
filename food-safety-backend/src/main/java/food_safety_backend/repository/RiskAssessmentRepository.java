
package food_safety_backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import food_safety_backend.entity.RiskAssessment;

@Repository
public interface RiskAssessmentRepository
        extends JpaRepository<RiskAssessment, Long> {

    List<RiskAssessment> findByVendorId(Long vendorId);

    long countByRiskLevelIgnoreCase(String riskLevel);

    boolean existsByVendorId(Long vendorId);
}
