package com.jobportal.controller;

import com.jobportal.model.Application;
import com.jobportal.model.Job;
import com.jobportal.model.User;
import com.jobportal.repository.ApplicationRepository;
import com.jobportal.repository.JobRepository;
import com.jobportal.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/applications")
@CrossOrigin(origins = "*")
public class ApplicationController {

    @Autowired
    private ApplicationRepository applicationRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JobRepository jobRepository;

    @PostMapping("/apply")
    public ResponseEntity<?> applyForJob(@RequestBody Map<String, Long> payload) {
        Long userId = payload.get("userId");
        Long jobId = payload.get("jobId");

        if (userId == null || jobId == null) {
            return ResponseEntity.badRequest().body("userId and jobId are required");
        }

        if (applicationRepository.existsByUserIdAndJobId(userId, jobId)) {
            return ResponseEntity.badRequest().body("Already applied for this job");
        }

        Optional<User> userOpt = userRepository.findById(userId);
        Optional<Job> jobOpt = jobRepository.findById(jobId);

        if (userOpt.isPresent() && jobOpt.isPresent()) {
            Application app = new Application(userOpt.get(), jobOpt.get(), "APPLIED");
            applicationRepository.save(app);
            return ResponseEntity.ok("Application submitted successfully");
        }

        return ResponseEntity.badRequest().body("Invalid user or job");
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Application>> getUserApplications(@PathVariable Long userId) {
        return ResponseEntity.ok(applicationRepository.findByUserId(userId));
    }

    @GetMapping("/job/{jobId}")
    public ResponseEntity<List<Application>> getJobApplications(@PathVariable Long jobId) {
        return ResponseEntity.ok(applicationRepository.findByJobId(jobId));
    }
    
    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        Optional<Application> appOpt = applicationRepository.findById(id);
        if (appOpt.isPresent()) {
            Application app = appOpt.get();
            app.setStatus(payload.get("status"));
            applicationRepository.save(app);
            return ResponseEntity.ok("Status updated");
        }
        return ResponseEntity.notFound().build();
    }
}
