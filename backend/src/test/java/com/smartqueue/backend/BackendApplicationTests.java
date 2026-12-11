package com.smartqueue.backend;

import com.smartqueue.BackendApplication;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

import static org.junit.jupiter.api.Assertions.*;

class BackendApplicationTests {

	@Test
	void applicationClassHasSpringBootAndSchedulingAnnotations() {
		assertNotNull(BackendApplication.class.getAnnotation(SpringBootApplication.class));
		assertNotNull(BackendApplication.class.getAnnotation(EnableScheduling.class));
	}

}
