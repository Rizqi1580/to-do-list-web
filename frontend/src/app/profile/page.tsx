'use client';

import { useState, useEffect } from "react";
import Navbar from "../../../components/Navbar";
import { userApi } from "../../../lib/api";
import { useAuth } from "../../../context/AuthContext";

export default function ProfilePage() {
  const { token } = useAuth();

  const [profile, setProfile] = useState<any>(null);
  const [name, setName] = useState("");
  const [oldPass, setOldPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  // load profile
  useEffect(() => {
    userApi.getProfile().then((data) => {
      setProfile(data);
      setName(data.name);
    });
  }, []);

  // update name
  async function saveName() {
    await userApi.updateName(name);
    alert("Name updated!");

    const updated = await userApi.getProfile();
    setProfile(updated);
  }

  // change password
  async function changePassword() {
    await userApi.changePassword(oldPass, newPass);
    alert("Password changed!");
    setOldPass("");
    setNewPass("");
  }

  // FIXED → upload avatar
  async function handleUploadAvatar() {
    if (!avatarFile) return alert("Please select a file first!");

    await userApi.uploadAvatar(avatarFile);
    alert("Avatar updated!");

    // reload profile
    const updated = await userApi.getProfile();
    setProfile(updated);
  }

  if (!profile)
    return <div className="text-center p-10">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-3xl mx-auto mt-10 p-6 bg-white shadow-md rounded-xl">
        <h1 className="text-3xl font-bold mb-8 text-gray-800">Edit Profile</h1>

        {/* Avatar Section */}
        <section className="mb-10">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">Profile Photo</h2>

          <div className="flex items-center gap-5">
            <img
              src={profile.avatar || "/default-avatar.png"}
              className="w-24 h-24 rounded-full object-cover border shadow-sm"
            />

            <div className="flex flex-col">
              <input
                type="file"
                className="block text-sm text-gray-700"
                onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
              />

              <button
                onClick={handleUploadAvatar}
                className="mt-3 w-fit px-5 py-2 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 transition"
              >
                Upload Photo
              </button>
            </div>
          </div>
        </section>

        {/* Name */}
        <section className="mb-10">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">Name</h2>

          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="border border-gray-300 p-3 rounded-lg w-full focus:ring-2 focus:ring-indigo-400 focus:outline-none"
          />

          <button
            onClick={saveName}
            className="mt-3 px-5 py-2 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 transition"
          >
            Save Name
          </button>
        </section>

        {/* Change Password */}
        <section>
          <h2 className="text-lg font-semibold text-gray-700 mb-4">Change Password</h2>

          <div className="grid gap-3">
            <input
              type="password"
              placeholder="Old Password"
              value={oldPass}
              onChange={(e) => setOldPass(e.target.value)}
              className="border border-gray-300 p-3 rounded-lg w-full focus:ring-2 focus:ring-red-300 focus:outline-none"
            />

            <input
              type="password"
              placeholder="New Password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              className="border border-gray-300 p-3 rounded-lg w-full focus:ring-2 focus:ring-red-300 focus:outline-none"
            />
          </div>

          <button
            onClick={changePassword}
            className="mt-4 px-5 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition"
          >
            Change Password
          </button>
        </section>
      </div>
    </div>
  );
}