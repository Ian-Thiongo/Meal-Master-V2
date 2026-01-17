import os
from dotenv import load_dotenv

# Force load .env from the current directory
load_dotenv()

# --- DEBUG CHECK START ---
print("\n🔍 --- DEBUG: GOOGLE AUTH CHECK ---")
client_id = os.getenv('GOOGLE_CLIENT_ID')
if client_id:
    print(f"✅ CLIENT_ID Found. Length: {len(client_id)}")
    if client_id.endswith(" "):
        print("❌ ERROR: Trailing space detected in .env!")
    elif not client_id.endswith(".apps.googleusercontent.com"):
        print("⚠️ WARNING: ID format looks wrong (should end in .apps.googleusercontent.com)")
    else:
        print("✨ Format looks correct.")
else:
    print("❌ GOOGLE_CLIENT_ID is None.")
print("-----------------------------------\n")
# --- DEBUG CHECK END ---

from app import create_app

app = create_app()

if __name__ == '__main__':
    app.run(debug=True, port=5000)


