import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main style={{ maxWidth: 800, margin: "0 auto", padding: 24, lineHeight: 1.7 }}>
      <Link
        href="/login"
        style={{
          display: "inline-block",
          marginBottom: 20,
          padding: "8px 16px",
          border: "1px solid #0f766e",
          borderRadius: 10,
          color: "#0f766e",
          fontWeight: 600,
          fontSize: 14,
          textDecoration: "none",
        }}
      >
        ← Back to Login
      </Link>

      <h1>Privacy Policy - ShikshaPay</h1>

      <h2>1. Hum kya data lete hain</h2>
      <p>School ka naam, admin ka naam aur mobile number, student ka naam, class, roll number, parent ka mobile number, aur fees payment ka record.</p>

      <h2>2. Kyun lete hain</h2>
      <p>Sirf fees ka hisaab rakhne, receipt banane, aur school ko report dikhane ke liye.</p>

      <h2>3. Data kisko dete hain</h2>
      <p>Kisi ko nahi. Ek school ka data dusre school ko nahi dikhta. Hum data bechte nahi hain aur ads ke liye use nahi karte.</p>

      <h2>4. Data surakshit kaise hai</h2>
      <p>Password encrypted rakha jata hai. Sirf school ka admin apne school ka data dekh sakta hai.</p>

      <h2>5. Data delete karwana ho toh</h2>
      <p>School humse sampark karke apna pura data delete karwa sakta hai.</p>

      <h2>6. Sampark</h2>
      <p>Email: chetanshindhe524@gmail.com</p>

      <Link
        href="/login"
        style={{
          display: "inline-block",
          marginTop: 24,
          padding: "10px 20px",
          background: "#0f766e",
          borderRadius: 10,
          color: "#fff",
          fontWeight: 600,
          fontSize: 14,
          textDecoration: "none",
        }}
      >
        ← Back to Login
      </Link>
    </main>
  );
}
