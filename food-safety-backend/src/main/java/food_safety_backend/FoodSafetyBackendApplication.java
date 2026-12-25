
package food_safety_backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class FoodSafetyBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(FoodSafetyBackendApplication.class, args);
    }
}
