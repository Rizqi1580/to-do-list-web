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
      setName(data.name || "");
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

  async function handleUploadAvatar() {
    if (!avatarFile) return alert("Please select a file first!");

    await userApi.uploadAvatar(avatarFile);
    alert("Avatar updated!");

    const updated = await userApi.getProfile();
    setProfile(updated);
  }

  if (!profile)
    return (
      <div className="min-h-full bg-gray-100">
        <Navbar />
        <div className="text-center p-10">Loading...</div>
      </div>
    );

  return (
    <div className="min-h-full bg-gray-100">
      <Navbar />

      {/* HEADER */}
      <header className="relative bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Edit Profile</h1>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main>
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          
          {/* Avatar Section */}
          <div className="rounded-lg bg-white shadow mb-6">
            <div className="px-4 py-6 sm:px-6">
              <h2 className="text-lg font-semibold text-gray-700 mb-4">Profile Photo</h2>

              <div className="flex items-center gap-5">
                <div className="w-24 h-24 rounded-full overflow-hidden border shadow-sm bg-gray-200 flex items-center justify-center">
                  {profile?.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt="Profile"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.src = '/default-avatar.png';
                      }}
                    />
                  ) : (
                    <span className="text-4xl text-gray-400">👤</span>
                  )}
                </div>

                <div className="flex flex-col">
                  <input
                    type="file"
                    accept="image/*"
                    className="block text-sm text-gray-700"
                    onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
                  />

                  <button
                    onClick={handleUploadAvatar}
                    disabled={!avatarFile}
                    className="mt-3 w-fit px-5 py-2 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
                  >
                    Upload Photo
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Name Section */}
          <div className="rounded-lg bg-white shadow mb-6">
            <div className="px-4 py-6 sm:px-6">
              <h2 className="text-lg font-semibold text-gray-700 mb-4">Name</h2>

              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className="border border-gray-300 p-3 rounded-lg w-full focus:ring-2 focus:ring-indigo-400 focus:outline-none"
              />

              <button
                onClick={saveName}
                className="mt-3 px-5 py-2 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 transition"
              >
                Save Name
              </button>
            </div>
          </div>

          {/* Change Password Section */}
          <div className="rounded-lg bg-white shadow">
            <div className="px-4 py-6 sm:px-6">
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
                disabled={!oldPass || !newPass}
                className="mt-4 px-5 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                Change Password
              </button>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}