"use client";

import { useState, useEffect } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Upload, AlertCircle, CheckCircle, Clock, Filter, Share2 } from "lucide-react";
import { AIRTABLE_CONFIG } from "@/lib/config";
import { CldUploadWidget } from "next-cloudinary";
import Image from "next/image";

interface Issue {
  id: string;
  fields: {
    Unit?: number;
    Category?: string;
    Description?: string;
    Status?: string;
    Attachments?: Array<{
      id: string;
      url: string;
      filename: string;
      size: number;
      type: string;
    }>;
    "Date Reported"?: string;
  };
}

interface FormData {
  unit: string;
  category: string;
  description: string;
  photo: string | null;
}

interface FormErrors {
  unit?: string;
  category?: string;
  description?: string;
}

const categories = [
  "Electrical",
  "Plumbing", 
  "Security",
  "maintenance"
];

const statusColors = {
  "Pending": "bg-orange-100 text-orange-700 border-orange-200",
  "In progress": "bg-blue-100 text-blue-700 border-blue-200", 
  "Resolved": "bg-green-100 text-green-700 border-green-200"
};

const statusIcons = {
  "Pending": Clock,
  "In progress": AlertCircle,
  "Resolved": CheckCircle
};

export default function IssueBoard() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [filteredIssues, setFilteredIssues] = useState<Issue[]>([]);
  const [form, setForm] = useState<FormData>({
    unit: "",
    category: "",
    description: "",
    photo: null,
  });
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("All");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [uploadStatus, setUploadStatus] = useState<string>("");

  // Fetch issues from Airtable
  const fetchIssues = async () => {
    try {
      const response = await axios.get(
        `https://api.airtable.com/v0/${AIRTABLE_CONFIG.BASE_ID}/${AIRTABLE_CONFIG.TABLE_NAME}?view=Grid%20view&sort%5B0%5D%5Bfield%5D=Date%20Reported&sort%5B0%5D%5Bdirection%5D=desc`,
        {
          headers: { 
            Authorization: `Bearer ${AIRTABLE_CONFIG.API_KEY}`,
          },
        }
      );
      setIssues(response.data.records);
    } catch (err) {
      console.error("Error fetching issues:", err);
      setError("Failed to fetch issues. Please check your Airtable configuration.");
    }
  };

  // Upload image to Airtable as attachment
  const uploadToAirtable = async (imageUrl: string) => {
    try {
      // First, we need to download the image and convert it to a file
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const file = new File([blob], 'issue-photo.jpg', { type: 'image/jpeg' });
      
      // Create FormData for Airtable attachment upload
      const formData = new FormData();
      formData.append('file', file);
      
      // Upload to Airtable's attachment endpoint
      const uploadResponse = await fetch(
        `https://api.airtable.com/v0/appf13MlVsEMdFTKh/Issues%202/attachments`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${AIRTABLE_CONFIG.API_KEY}`,
          },
          body: formData,
        }
      );
      
      if (!uploadResponse.ok) {
        throw new Error('Failed to upload attachment to Airtable');
      }
      
      const uploadResult = await uploadResponse.json();
      return uploadResult.id; // Return the attachment ID
    } catch (error) {
      console.error('Error uploading to Airtable:', error);
      return null;
    }
  };

  // Handle photo upload
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handlePhotoUpload = (result: any) => {
    if (result.event === "success") {
      setForm({ ...form, photo: result.info.secure_url });
      setUploadStatus("Photo uploaded successfully!");
      setTimeout(() => setUploadStatus(""), 3000);
    } else if (result.event === "error") {
      setUploadStatus("Upload failed. Please try again.");
      setTimeout(() => setUploadStatus(""), 3000);
    } else if (result.event === "uploading") {
      setUploadStatus("Uploading...");
    }
  };

  // Initial load + auto-refresh every 30s
  useEffect(() => {
    fetchIssues();
    const interval = setInterval(fetchIssues, 30000);
    return () => clearInterval(interval);
  }, []);

  // Apply filter
  useEffect(() => {
    if (filter === "All") {
      setFilteredIssues(issues);
    } else {
      const filtered = issues.filter(
        (record) => record.fields.Status === filter
      );
      setFilteredIssues(filtered);
    }
  }, [issues, filter]);

  // Handle share button
  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Community Issue Tracker - Huntingdon Terrace',
          text: 'Check out our community issue tracker!',
          url: window.location.href,
        });
      } catch (err) {
        console.log('Error sharing:', err);
      }
    } else {
      // Fallback: Copy link to clipboard
      try {
        await navigator.clipboard.writeText(window.location.href);
        setSuccess('Link copied to clipboard!');
        setTimeout(() => setSuccess(null), 2000);
      } catch (err) {
        console.log('Error copying to clipboard:', err);
      }
    }
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    setFormErrors({});

    // Validate all fields
    const errors: FormErrors = {};
    
    // Validate unit number
    const unitNumber = parseInt(form.unit);
    if (!form.unit.trim()) {
      errors.unit = "Unit number is required";
    } else if (isNaN(unitNumber) || unitNumber <= 0) {
      errors.unit = "Please enter a valid unit number (e.g., 101, 102, 201)";
    }
    
    // Validate category
    if (!form.category.trim()) {
      errors.category = "Category is required";
    }
    
    // Validate description
    if (!form.description.trim()) {
      errors.description = "Description is required";
    }
    
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      setLoading(false);
      return;
    }

    try {
      const fields: {
        Unit: number;
        Category: string;
        Description: string;
        Status: string;
        "Date Reported": string;
        Attachments?: string[];
      } = {
        Unit: unitNumber,
        Category: form.category,
        Description: form.description,
        Status: "Pending",
        "Date Reported": new Date().toISOString().split('T')[0],
      };

      // Upload photo to Airtable if provided
      if (form.photo) {
        setUploadStatus("Uploading photo to Airtable...");
        const attachmentId = await uploadToAirtable(form.photo);
        if (attachmentId) {
          fields.Attachments = [attachmentId];
          setUploadStatus("Photo uploaded to Airtable successfully!");
        } else {
          setUploadStatus("Failed to upload photo to Airtable");
        }
      }

      await axios.post(
        `https://api.airtable.com/v0/${AIRTABLE_CONFIG.BASE_ID}/${AIRTABLE_CONFIG.TABLE_NAME}`,
        { fields },
        {
          headers: {
            Authorization: `Bearer ${AIRTABLE_CONFIG.API_KEY}`,
            "Content-Type": "application/json",
          },
        }
      );

      setSuccess("Issue submitted successfully!");
      setForm({ unit: "", category: "", description: "", photo: null });
      setUploadStatus("");
      fetchIssues();
    } catch (err) {
      console.error("Error submitting issue:", err);
      setError("Error submitting issue. Please try again.");
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-bold text-gray-800 mb-2">
            Community Issue Tracker
          </h1>
          <p className="text-lg text-gray-600">Huntingdon Terrace</p>
        </motion.div>

        {/* Navigation Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-col sm:flex-row gap-4 mb-8"
        >
          <button
            onClick={() => document.getElementById('report-form')?.scrollIntoView({ behavior: 'smooth' })}
            className="flex-1 bg-blue-600 text-white py-4 px-6 rounded-xl font-semibold hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all flex items-center justify-center shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            Report an Issue
          </button>
          <button
            onClick={() => document.getElementById('current-issues')?.scrollIntoView({ behavior: 'smooth' })}
            className="flex-1 bg-green-600 text-white py-4 px-6 rounded-xl font-semibold hover:bg-green-700 focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-all flex items-center justify-center shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            Current Issues
          </button>
        </motion.div>

        {/* Success/Error Messages */}
        <AnimatePresence>
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-6 p-4 bg-green-100 border border-green-300 text-green-700 rounded-xl"
            >
              {success}
            </motion.div>
          )}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-6 p-4 bg-red-100 border border-red-300 text-red-700 rounded-xl"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Report Form */}
        <motion.div
          id="report-form"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white shadow-lg rounded-2xl p-6 mb-8"
        >
          <h2 className="text-2xl font-semibold mb-6 text-gray-800 flex items-center">
            <AlertCircle className="mr-2 text-blue-600" />
            Report an Issue
          </h2>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Unit Number
                </label>
                <input
                  type="text"
                  placeholder="e.g., 101, 102, 201, etc."
                  className={`w-full border p-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-gray-900 placeholder-gray-500 ${
                    formErrors.unit ? 'border-red-500 bg-red-50' : 'border-gray-300'
                  }`}
                  value={form.unit}
                  onChange={(e) => {
                    setForm({ ...form, unit: e.target.value });
                    if (formErrors.unit) {
                      setFormErrors({ ...formErrors, unit: undefined });
                    }
                  }}
                  required
                />
                {formErrors.unit && (
                  <p className="text-red-500 text-sm mt-1">{formErrors.unit}</p>
                )}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category
                </label>
                <select
                  className={`w-full border p-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-gray-900 ${
                    formErrors.category ? 'border-red-500 bg-red-50' : 'border-gray-300'
                  }`}
                  value={form.category}
                  onChange={(e) => {
                    setForm({ ...form, category: e.target.value });
                    if (formErrors.category) {
                      setFormErrors({ ...formErrors, category: undefined });
                    }
                  }}
                  required
                >
                  <option value="">Select Category</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                {formErrors.category && (
                  <p className="text-red-500 text-sm mt-1">{formErrors.category}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                placeholder="Please describe the issue in detail..."
                rows={4}
                className={`w-full border p-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none text-gray-900 placeholder-gray-500 ${
                  formErrors.description ? 'border-red-500 bg-red-50' : 'border-gray-300'
                }`}
                value={form.description}
                onChange={(e) => {
                  setForm({ ...form, description: e.target.value });
                  if (formErrors.description) {
                    setFormErrors({ ...formErrors, description: undefined });
                  }
                }}
                required
              />
              {formErrors.description && (
                <p className="text-red-500 text-sm mt-1">{formErrors.description}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Photo (Optional)
              </label>
              <CldUploadWidget
                uploadPreset="ml_default"
                onUpload={handlePhotoUpload}
                options={{
                  maxFiles: 1,
                  resourceType: "image",
                  maxFileSize: 5000000, // 5MB
                }}
              >
                {({ open }) => (
                  <div
                    onClick={() => open()}
                    className={`flex items-center justify-center w-full p-4 border-2 border-dashed rounded-xl cursor-pointer transition-all ${
                      form.photo 
                        ? 'border-green-400 bg-green-50' 
                        : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50'
                    }`}
                  >
                    <div className="text-center">
                      <Camera className={`mx-auto h-8 w-8 mb-2 ${
                        form.photo ? 'text-green-500' : 'text-gray-400'
                      }`} />
                      <p className={`text-sm ${
                        form.photo ? 'text-green-600' : 'text-gray-600'
                      }`}>
                        {form.photo ? "Photo uploaded ✓" : "Click to upload a photo"}
                      </p>
                      {uploadStatus && (
                        <p className={`text-xs mt-1 ${
                          uploadStatus.includes('successfully') ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {uploadStatus}
                        </p>
                      )}
                      {form.photo && (
          <Image
                          src={form.photo}
                          alt="Uploaded"
                          width={60}
                          height={60}
                          className="mt-2 h-15 w-15 object-cover rounded-lg mx-auto"
                        />
                      )}
                    </div>
                  </div>
                )}
              </CldUploadWidget>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-3 px-6 rounded-xl font-medium hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Submitting...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-5 w-5" />
                  Submit Issue
                </>
              )}
            </button>
          </form>
        </motion.div>

        {/* Divider */}
        <div id="current-issues" className="flex items-center my-8">
          <div className="flex-1 border-t border-gray-300"></div>
          <div className="px-4 text-gray-500 font-medium">Current Issues</div>
          <div className="flex-1 border-t border-gray-300"></div>
        </div>

        {/* Filter Bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="flex flex-wrap gap-2 mb-6"
        >
          <Filter className="h-5 w-5 text-gray-500 mt-1" />
          {["All", "Pending", "In progress", "Resolved"].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                filter === status
                  ? "bg-blue-600 text-white shadow-md"
                  : "bg-white border border-gray-300 text-gray-700 hover:bg-blue-50 hover:border-blue-300"
              }`}
            >
              {status}
            </button>
          ))}
        </motion.div>

        {/* Issues List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="space-y-4"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-semibold text-gray-800">
              Current Issues ({filteredIssues.length})
            </h2>
            <button
              onClick={handleShare}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all shadow-md hover:shadow-lg transform hover:scale-105"
            >
              <Share2 className="h-5 w-5" />
              <span className="hidden sm:inline">Share</span>
            </button>
          </div>
          
          <AnimatePresence>
            {filteredIssues.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-12"
              >
                <AlertCircle className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <p className="text-gray-500 text-lg">No issues found.</p>
              </motion.div>
            ) : (
              filteredIssues.map((record, index) => {
                const { Unit, Category, Description, Status, Attachments, "Date Reported": dateReported } = record.fields;
                const StatusIcon = statusIcons[Status as keyof typeof statusIcons] || Clock;
                const colorClass = statusColors[Status as keyof typeof statusColors] || statusColors.Pending;
                const photoUrl = Attachments && Attachments.length > 0 ? Attachments[0].url : null;

                return (
                  <motion.div
                    key={record.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-white p-6 rounded-xl shadow-md border border-gray-200 hover:shadow-lg transition-all"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg text-gray-800 mb-1">
                          {Category || "Unnamed Issue"}
                        </h3>
                        {Unit && (
                          <p className="text-sm text-gray-600 mb-2">Unit: {Unit}</p>
                        )}
                      </div>
                      <span
                        className={`px-3 py-1 text-sm font-medium rounded-lg border flex items-center ${colorClass}`}
                      >
                        <StatusIcon className="h-4 w-4 mr-1" />
                        {Status || "Pending"}
                      </span>
                    </div>
                    
                    <div className="flex gap-4">
                      <div className="flex-1">
                        <p className="text-gray-700 leading-relaxed">
                          {Description || "No description provided"}
                        </p>
                      </div>
                      
                      {/* Photo Thumbnail */}
                      {photoUrl && (
                        <div className="flex-shrink-0">
          <Image
                            src={photoUrl}
                            alt="Issue photo"
                            width={80}
                            height={80}
                            className="rounded-lg object-cover border border-gray-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                            onClick={() => window.open(photoUrl, '_blank')}
                          />
                        </div>
                      )}
                    </div>
                    
                    <div className="mt-4 pt-3 border-t border-gray-100">
                      <div className="flex justify-between items-center">
                        <p className="text-xs text-gray-500">
                          Issue ID: {record.id.slice(-8)}
                        </p>
                        <p className="text-xs text-gray-500">
                          Submitted: {dateReported ? new Date(dateReported).toLocaleDateString() : 'Unknown'}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </motion.div>
      </div>
      
      {/* Footer */}
      <footer className="mt-12 py-6 border-t border-gray-200 bg-gray-50">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm text-gray-600">
            A vAIb App
          </p>
        </div>
      </footer>
    </div>
  );
}