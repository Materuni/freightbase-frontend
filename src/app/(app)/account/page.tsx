"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button, Card, Badge, Field, PageLoader } from "@/components/primitives";
import { IconUsers } from "@/components/icons";

interface MeProfile {
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  display_name: string;
  role: string | null;
  archetype: string | null;
  job_category_name: string | null;
  membership_status: string | null;
  tenant: { id: string; name: string; schema: string } | null;
}

function roleLabel(role: string | null, archetype: string | null, jobTitle: string | null) {
  if (!role) return "—";
  const roles: Record<string, string> = { owner: "Owner", admin: "Administrator", staff: "Staff", viewer: "Viewer" };
  const seats: Record<string, string> = {
    hod: "Head of Department", finance: "Head of Finance", cashier: "Cashier",
  };
  const base = roles[role] ?? role;
  const desk = jobTitle || (archetype && seats[archetype]) || "";
  return desk ? `${base} · ${desk}` : base;
}

export default function MyAccountPage() {
  const setSession = useAuth((s) => s.setSession);
  const [profile, setProfile] = useState<MeProfile | null>(null);
  const [profileForm, setProfileForm] = useState({ first_name: "", last_name: "", phone: "" });
  const [passwordForm, setPasswordForm] = useState({ current_password: "", new_password: "", new_password_confirm: "" });
  const [profileBusy, setProfileBusy] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null);
  const [passwordErr, setPasswordErr] = useState<string | null>(null);

  const load = () =>
    api.get("/api/v1/auth/me/").then((r) => {
      setProfile(r.data);
      setProfileForm({
        first_name: r.data.first_name ?? "",
        last_name: r.data.last_name ?? "",
        phone: r.data.phone ?? "",
      });
      setSession({ displayName: r.data.display_name ?? r.data.email });
    }).catch(() => setProfile(null));

  useEffect(() => { load(); }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileBusy(true); setProfileErr(null); setProfileMsg(null);
    try {
      const { data } = await api.patch("/api/v1/auth/me/", profileForm);
      setProfile(data);
      setSession({ displayName: data.display_name ?? data.email });
      setProfileMsg("Profile updated.");
    } catch (e: any) {
      const d = e.response?.data;
      setProfileErr(typeof d === "object" ? Object.values(d).flat().join(" ") : "Couldn't save profile.");
    } finally { setProfileBusy(false); }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordErr(null); setPasswordMsg(null);
    if (passwordForm.new_password !== passwordForm.new_password_confirm) {
      setPasswordErr("New passwords don't match.");
      return;
    }
    if (passwordForm.new_password.length < 8) {
      setPasswordErr("New password must be at least 8 characters.");
      return;
    }
    setPasswordBusy(true);
    try {
      await api.post("/api/v1/auth/change-password/", passwordForm);
      setPasswordForm({ current_password: "", new_password: "", new_password_confirm: "" });
      setPasswordMsg("Password changed successfully.");
    } catch (e: any) {
      setPasswordErr(e.response?.data?.detail ?? "Couldn't change password.");
    } finally { setPasswordBusy(false); }
  }

  if (!profile) return <PageLoader />;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">
          <span className="text-brand-500"><IconUsers /></span> My account
        </h1>
        <p className="text-sm text-ink-500">Manage your personal details and sign-in credentials.</p>
      </div>

      <div className="space-y-6">
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-ink-900">Profile</h2>
          <p className="mt-1 text-sm text-ink-500">Your name appears on cash requests, approvals, and team lists.</p>
          <form onSubmit={saveProfile} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="First name" placeholder="e.g. Amina" value={profileForm.first_name}
                onChange={(e) => setProfileForm({ ...profileForm, first_name: e.target.value })} required autoFocus />
              <Field label="Last name" placeholder="e.g. Juma" value={profileForm.last_name}
                onChange={(e) => setProfileForm({ ...profileForm, last_name: e.target.value })} required />
            </div>
            <Field label="Email" type="email" value={profile.email} disabled
              hint="Email is your sign-in identifier and can't be changed here." />
            <Field label="Phone" placeholder="+255 712 345 678" type="tel" value={profileForm.phone}
              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} />
            {profileErr && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{profileErr}</p>}
            {profileMsg && <p className="rounded-lg bg-success-50 px-3 py-2 text-sm text-success-700">{profileMsg}</p>}
            <div className="flex justify-end">
              <Button type="submit" loading={profileBusy} loadingLabel="Saving…">Save profile</Button>
            </div>
          </form>
        </Card>

        <Card className="p-6">
          <h2 className="text-lg font-semibold text-ink-900">Workspace</h2>
          <p className="mt-1 text-sm text-ink-500">Your access on this workspace — contact an administrator to change role.</p>
          <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-ink-500">Workspace</dt>
              <dd className="mt-1 text-sm font-semibold text-ink-900">{profile.tenant?.name ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-ink-500">Role</dt>
              <dd className="mt-1 text-sm font-semibold capitalize text-ink-900">{roleLabel(profile.role, profile.archetype, profile.job_category_name)}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-ink-500">Status</dt>
              <dd className="mt-1"><Badge value={profile.membership_status ?? "unknown"} /></dd>
            </div>
          </dl>
          <p className="mt-4 text-sm text-ink-500">
            Need to manage team members? <Link href="/team" className="font-semibold text-brand-600 hover:text-brand-700">Go to Team</Link>
          </p>
        </Card>

        <Card className="p-6">
          <h2 className="text-lg font-semibold text-ink-900">Payroll & loans</h2>
          <p className="mt-1 text-sm text-ink-500">Self-service views of your compensation, loans, and advances.</p>
          <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {[
              { href: "/account/salaries", label: "My salaries" },
              { href: "/account/loans", label: "My loans" },
              { href: "/account/loans/new", label: "Request a loan" },
              { href: "/account/guarantor-loans", label: "Guarantor loans" },
              { href: "/account/advances", label: "My advances" },
            ].map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="block rounded-xl border border-ink-100 px-4 py-3 text-sm font-semibold text-ink-800 hover:border-brand-200 hover:bg-brand-50/40">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-6">
          <h2 className="text-lg font-semibold text-ink-900">Change password</h2>
          <p className="mt-1 text-sm text-ink-500">Use a strong password you don't use anywhere else.</p>
          <form onSubmit={changePassword} className="mt-5 space-y-4">
            <Field label="Current password" placeholder="Enter your current password" type="password" value={passwordForm.current_password}
              onChange={(e) => setPasswordForm({ ...passwordForm, current_password: e.target.value })} required autoComplete="current-password" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="New password" placeholder="At least 8 characters" type="password" value={passwordForm.new_password}
                onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })} required minLength={8} autoComplete="new-password" />
              <Field label="Confirm new password" placeholder="Re-enter your new password" type="password" value={passwordForm.new_password_confirm}
                onChange={(e) => setPasswordForm({ ...passwordForm, new_password_confirm: e.target.value })} required minLength={8} autoComplete="new-password" />
            </div>
            {passwordErr && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{passwordErr}</p>}
            {passwordMsg && <p className="rounded-lg bg-success-50 px-3 py-2 text-sm text-success-700">{passwordMsg}</p>}
            <div className="flex justify-end">
              <Button type="submit" loading={passwordBusy} loadingLabel="Updating…">Change password</Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
