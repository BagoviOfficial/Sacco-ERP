
"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";

const initialForm = {
  firstName: "",
  middleName: "",
  lastName: "",
  phone: "",
  email: "",
  memberNumber: "",
  membershipCategory: "ORDINARY"
};

export default function MemberRegistrationForm() {
  const router = useRouter();
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  function update(field: keyof typeof initialForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const response = await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const result = await response.json();

      if (!response.ok) {
        setError(result.error || "Registration failed.");
        return;
      }

      setSuccess("Member " + result.member.memberNumber + " was registered and is pending approval.");
      setForm(initialForm);
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="member-form" onSubmit={submit}>
      <div className="member-form-heading">
        <div><UserPlus size={18} /><div><h2>Register a member</h2><p>Create a membership record. Vehicle ownership is not required.</p></div></div>
      </div>
      <div className="member-form-grid">
        <label>First name<input required minLength={2} value={form.firstName} onChange={(e) => update("firstName", e.target.value)} /></label>
        <label>Middle name <span>Optional</span><input value={form.middleName} onChange={(e) => update("middleName", e.target.value)} /></label>
        <label>Last name<input required minLength={2} value={form.lastName} onChange={(e) => update("lastName", e.target.value)} /></label>
        <label>Phone number<input required type="tel" minLength={7} placeholder="+254…" value={form.phone} onChange={(e) => update("phone", e.target.value)} /></label>
        <label>Email address <span>Optional</span><input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} /></label>
        <label>Member number<input required value={form.memberNumber} onChange={(e) => update("memberNumber", e.target.value.toUpperCase())} /></label>
        <label>Membership category<select value={form.membershipCategory} onChange={(e) => update("membershipCategory", e.target.value)}><option value="ORDINARY">Ordinary</option><option value="ASSOCIATE">Associate</option><option value="CORPORATE">Corporate</option></select></label>
      </div>
      {error && <p className="member-message error" role="alert">{error}</p>}
      {success && <p className="member-message success" role="status">{success}</p>}
      <div className="member-form-actions"><p>New registrations are saved with <b>Pending</b> status.</p><button disabled={saving} type="submit">{saving ? "Saving…" : "Register member"}</button></div>
    </form>
  );
}
