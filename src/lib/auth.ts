import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import { getDatabase, getMongoClient, withConnectionGate } from "@/lib/mongodb";

// One shared MongoClient per runtime (see @/lib/mongodb): never closed, reused
// across requests, and reconnected instead of reused if it was ever closed.
// The adapter factory's result is gated so every Better Auth database
// operation awaits a healthy connection first — a failed connect can no
// longer poison later requests with MongoTopologyClosedError.
const mongoAdapterFactory = mongodbAdapter(getDatabase(), { client: getMongoClient() });

export const auth = betterAuth({
    database: (options: Parameters<typeof mongoAdapterFactory>[0]) =>
        withConnectionGate(mongoAdapterFactory(options)),
    user: {
        additionalFields: {
            role: {
                type: ["customer", "vendor ", "admin"],
                required: true,
                input: true,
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
            mapProfileToUser: () => ({ role: "customer" }),
        }, 
    }, 
    plugins: [
        jwt(), 
    ],
    session:{
        cookieCache:{
            enabled: true,
            strategy: 'jwt',
            maxAge: 7 * 24 * 60 * 60,
        }
    }
});