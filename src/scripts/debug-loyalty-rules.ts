import { listGraphRules } from "@/lib/loyalty/graph";

async function main() {
    try {
        console.log("Fetching loyalty rules...");
        const rules = await listGraphRules();
        console.log("Rules fetched:", rules.length);
        if (rules.length > 0) {
            console.log("First rule keys:", Object.keys(rules[0]));
            console.log("First rule sample:", JSON.stringify(rules[0], null, 2));
        } else {
            console.log("No rules found.");
        }
    } catch (e) {
        console.error("Error fetching rules:", e);
    }
}

main().catch(console.error);
