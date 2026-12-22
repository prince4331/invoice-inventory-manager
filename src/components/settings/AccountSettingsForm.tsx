"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateProfile, updatePassword } from "@/lib/actions/account-actions";
import { toast } from "@/components/ui/use-toast";
import { Loader2, User, Lock } from "lucide-react";

interface AccountSettingsFormProps {
  user: {
    name: string;
    email: string;
  };
}

export function AccountSettingsForm({ user }: AccountSettingsFormProps) {
  // Profile state
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileErrors, setProfileErrors] = useState<{ name?: string; email?: string }>({});

  // Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<{ current?: string; new?: string; confirm?: string }>({});

  const validateProfile = () => {
    const errors: typeof profileErrors = {};
    if (!name.trim()) errors.name = "Name is required";
    if (!email.trim()) errors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Invalid email";
    setProfileErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validatePassword = () => {
    const errors: typeof passwordErrors = {};
    if (!currentPassword) errors.current = "Current password is required";
    if (!newPassword) errors.new = "New password is required";
    else if (newPassword.length < 8) errors.new = "Must be at least 8 characters";
    else if (!/[A-Z]/.test(newPassword)) errors.new = "Must contain an uppercase letter";
    else if (!/[a-z]/.test(newPassword)) errors.new = "Must contain a lowercase letter";
    else if (!/[0-9]/.test(newPassword)) errors.new = "Must contain a number";
    if (!confirmPassword) errors.confirm = "Please confirm your password";
    else if (newPassword !== confirmPassword) errors.confirm = "Passwords do not match";
    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleProfileSave = async () => {
    if (!validateProfile()) return;
    setProfileSaving(true);
    const fd = new FormData();
    fd.set("name", name.trim());
    fd.set("email", email.trim());
    const result = await updateProfile(fd);
    setProfileSaving(false);
    if (result.success) {
      toast("success", "Profile updated successfully");
    } else {
      toast("error", result.error || "Failed to update profile");
    }
  };

  const handlePasswordSave = async () => {
    if (!validatePassword()) return;
    setPasswordSaving(true);
    const fd = new FormData();
    fd.set("currentPassword", currentPassword);
    fd.set("newPassword", newPassword);
    fd.set("confirmPassword", confirmPassword);
    const result = await updatePassword(fd);
    setPasswordSaving(false);
    if (result.success) {
      toast("success", "Password changed successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } else {
      toast("error", result.error || "Failed to change password");
    }
  };

  return (
    <div className="space-y-8">
      {/* Profile Section */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <User className="h-5 w-5 text-blue-600" />
          <h3 className="text-base font-semibold text-slate-800">Profile</h3>
        </div>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="profile-name" className="text-slate-700">Name</Label>
            <Input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10"
              maxLength={100}
            />
            {profileErrors.name && <p className="text-xs text-red-500">{profileErrors.name}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="profile-email" className="text-slate-700">Email</Label>
            <Input
              id="profile-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10"
              maxLength={200}
            />
            {profileErrors.email && <p className="text-xs text-red-500">{profileErrors.email}</p>}
          </div>
          <Button
            onClick={handleProfileSave}
            disabled={profileSaving || (name === user.name && email === user.email)}
            className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white"
          >
            {profileSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {profileSaving ? "Saving..." : "Save Profile"}
          </Button>
        </div>
      </div>

      {/* Password Section */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Lock className="h-5 w-5 text-amber-600" />
          <h3 className="text-base font-semibold text-slate-800">Change Password</h3>
        </div>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="current-password" className="text-slate-700">Current Password</Label>
            <Input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="h-10"
              placeholder="Enter current password"
            />
            {passwordErrors.current && <p className="text-xs text-red-500">{passwordErrors.current}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-password" className="text-slate-700">New Password</Label>
            <Input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-10"
              placeholder="Min 8 chars, uppercase, lowercase, number"
            />
            {passwordErrors.new && <p className="text-xs text-red-500">{passwordErrors.new}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-password" className="text-slate-700">Confirm New Password</Label>
            <Input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="h-10"
              placeholder="Re-enter new password"
            />
            {passwordErrors.confirm && <p className="text-xs text-red-500">{passwordErrors.confirm}</p>}
          </div>
          <Button
            onClick={handlePasswordSave}
            disabled={passwordSaving || !currentPassword || !newPassword || !confirmPassword}
            className="bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white"
          >
            {passwordSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {passwordSaving ? "Changing..." : "Change Password"}
          </Button>
        </div>
      </div>
    </div>
  );
}
