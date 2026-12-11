package com.smartqueue.config;

import org.bson.Document;
import org.springframework.boot.CommandLineRunner;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class MigrationRunner implements CommandLineRunner {

    private final MongoTemplate mongoTemplate;

    public MigrationRunner(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    @Override
    public void run(String... args) throws Exception {
        System.out.println("Running Business Schema Migration...");
        
        List<Document> businesses = mongoTemplate.getCollection("businesses").find().into(new java.util.ArrayList<>());
        int migrated = 0;
        
        for (Document doc : businesses) {
            boolean needsUpdate = false;
            
            // Migrate string address to BusinessAddress object
            Object addressObj = doc.get("address");
            if (addressObj instanceof String) {
                Document newAddress = new Document();
                newAddress.put("street", (String) addressObj);
                doc.put("address", newAddress);
                needsUpdate = true;
            }
            
            // Migrate openingTime and closingTime to timings object
            Object openingTime = doc.get("openingTime");
            Object closingTime = doc.get("closingTime");
            
            if (openingTime != null || closingTime != null) {
                Document timings = new Document();
                if (openingTime instanceof String) {
                    timings.put("openingTime", openingTime);
                }
                if (closingTime instanceof String) {
                    timings.put("closingTime", closingTime);
                }
                doc.put("timings", timings);
                doc.remove("openingTime");
                doc.remove("closingTime");
                needsUpdate = true;
            }
            
            // Migrate string location to GeoLocation object
            Object locationObj = doc.get("location");
            if (locationObj instanceof String) {
                String locStr = (String) locationObj;
                if (locStr.contains(",")) {
                    try {
                        String[] parts = locStr.split(",");
                        Document newLocation = new Document();
                        newLocation.put("latitude", Double.parseDouble(parts[0].trim()));
                        newLocation.put("longitude", Double.parseDouble(parts[1].trim()));
                        doc.put("location", newLocation);
                        needsUpdate = true;
                    } catch (Exception e) {
                        // ignore parse errors
                    }
                }
            }
            
            if (needsUpdate) {
                mongoTemplate.getCollection("businesses").replaceOne(new Document("_id", doc.get("_id")), doc);
                migrated++;
            }
        }
        
        System.out.println("Migration complete. Migrated " + migrated + " business records.");
    }
}
