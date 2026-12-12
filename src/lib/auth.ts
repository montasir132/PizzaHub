import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";

const client = new MongoClient(process.env.MONGODB_URI as string);
const db = client.db("PizzaHub");

export const auth = betterAuth({
    database: mongodbAdapter(db, {
        client,
    }),
    user: {
        additionalFields: {
            role: {
                type: ["customer", "vendor ", "admin"],
                required: true,
                input: true,
                // Social (Google) sign-ups don't send a role in the request, so
                // Better Auth would reject them with "role is required". The
                // default is applied on create only → new Google users become
                // customers. Email sign-ups still send their chosen role.
                defaultValue: "customer",
            },
        },
    },
    emailAndPassword: { 
        enabled: true, 
    }, 
    socialProviders: { 
        google: { 
            clientId: process.env.GOOGLE_CLIENT_ID as string, 
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string, 
        }, 
    }, 
});