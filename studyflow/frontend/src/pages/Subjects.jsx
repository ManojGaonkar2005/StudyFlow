import React, { useState, useEffect } from 'react';
import { subjectsAPI } from '../services/api';
import { toast } from 'react-toastify';

import { 
  FiPlus, 
  FiEdit2, 
  FiTrash2, 
  FiBook, 
  FiTarget, 
  FiClock, 
  FiStar,
  FiLink,
  FiX
} from 'react-icons/fi';

import LoadingSpinner from '../components/LoadingSpinner';
import ProgressBar from '../components/ProgressBar';

const Subjects = () => {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);

  const [showResourceModal, setShowResourceModal] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    target_hours: '',
    color: '#3B82F6'
  });

  const [resourceForm, setResourceForm] = useState({
    title: '',
    url: '',
    type: 'link'
  });

  const colors = [
    '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
    '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#6366F1'
  ];

  useEffect(() => {
    fetchSubjects();
  }, []);

  const fetchSubjects = async () => {
    try {
      const response = await subjectsAPI.getAll();

      // SAFETY: Ensure it's always an array
      if (Array.isArray(response.data)) {
        setSubjects(response.data);
      } else if (response.data && Array.isArray(response.data.subjects)) {
        setSubjects(response.data.subjects);
      } else {
        setSubjects([]);
      }

    } catch (error) {
      console.error('Error fetching subjects:', error);
      toast.error('Failed to load subjects');
      setSubjects([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (editingSubject) {
        await subjectsAPI.update(editingSubject._id, formData);
        toast.success('Subject updated successfully');
      } else {
        await subjectsAPI.create(formData);
        toast.success('Subject created successfully');
      }
      
      fetchSubjects();
      closeModal();
    } catch (error) {
      console.error('Error saving subject:', error);
      toast.error('Failed to save subject');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this subject?')) return;
    
    try {
      await subjectsAPI.delete(id);
      toast.success('Subject deleted successfully');
      fetchSubjects();
    } catch (error) {
      console.error('Error deleting subject:', error);
      toast.error('Failed to delete subject');
    }
  };

  const handleAddResource = async (e) => {
    e.preventDefault();
    
    if (!selectedSubject) return;
    
    try {
      await subjectsAPI.addResource(selectedSubject._id, resourceForm);
      toast.success('Resource added successfully');
      fetchSubjects();
      closeResourceModal();
    } catch (error) {
      console.error('Error adding resource:', error);
      toast.error('Failed to add resource');
    }
  };

  const handleDeleteResource = async (subjectId, resourceId) => {
    try {
      await subjectsAPI.removeResource(subjectId, resourceId);
      toast.success('Resource removed successfully');
      fetchSubjects();
    } catch (error) {
      console.error('Error removing resource:', error);
      toast.error('Failed to remove resource');
    }
  };

  const openModal = (subject = null) => {
    if (subject) {
      setEditingSubject(subject);
      setFormData({
        name: subject.name,
        target_hours: subject.target_hours,
        color: subject.color
      });
    } else {
      setEditingSubject(null);
      setFormData({
        name: '',
        target_hours: '',
        color: '#3B82F6'
      });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingSubject(null);
    setFormData({
      name: '',
      target_hours: '',
      color: '#3B82F6'
    });
  };

  const openResourceModal = (subject) => {
    setSelectedSubject(subject);
    setShowResourceModal(true);
  };

  const closeResourceModal = () => {
    setShowResourceModal(false);
    setSelectedSubject(null);
    setResourceForm({
      title: '',
      url: '',
      type: 'link'
    });
  };

  const formatTime = (minutes = 0) => {
    const total = Number(minutes) || 0;
    const hours = Math.floor(total / 60);
    const mins = total % 60;
    return `${hours}h ${mins}m`;
  };

  if (loading) return <LoadingSpinner size="large" />;

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Subjects</h1>
        <button onClick={() => openModal()} className="btn-primary flex items-center space-x-2">
          <FiPlus className="w-4 h-4" />
          <span>Add Subject</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card-hover">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-blue-100 text-blue-600">
              <FiBook className="w-6 h-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Subjects</p>
              <p className="text-2xl font-bold text-gray-900">{subjects.length}</p>
            </div>
          </div>
        </div>

        <div className="card-hover">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-100 text-green-600">
              <FiTarget className="w-6 h-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Completed Goals</p>
              <p className="text-2xl font-bold text-gray-900">
                {subjects.filter(s => (s.progress || 0) >= 100).length}
              </p>
            </div>
          </div>
        </div>

        <div className="card-hover">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-purple-100 text-purple-600">
              <FiClock className="w-6 h-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Study Time</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatTime(subjects.reduce((sum, s) => sum + (s.totalMinutes || 0), 0))}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Subjects List */}
      {subjects.length === 0 ? (
        <div className="card text-center py-12">
          <FiBook className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No subjects yet</h3>
          <p className="text-gray-600 mb-6">Add your first subject.</p>
          <button onClick={() => openModal()} className="btn-primary mx-auto flex items-center space-x-2">
            <FiPlus className="w-4 h-4" />
            <span>Create Subject</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

          {subjects.map((subject) => (
            <div key={subject._id} className="card-hover">

              {/* Top section */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center">
                  <span className="w-4 h-4 rounded-full mr-3" style={{ background: subject.color }}></span>
                  <h3 className="text-lg font-semibold text-gray-900">{subject.name}</h3>
                </div>

                <div className="flex space-x-2">
                  <button onClick={() => openModal(subject)} className="p-1 text-gray-400 hover:text-gray-600">
                    <FiEdit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(subject._id)} className="p-1 text-gray-400 hover:text-red-600">
                    <FiTrash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Stats */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Progress</span>
                  <span className="font-medium">{Math.round(subject.progress || 0)}%</span>
                </div>

                <ProgressBar
                  progress={subject.progress || 0}
                  color={(subject.progress || 0) >= 100 ? 'success' : 'primary'}
                  height="h-2"
                />

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center">
                    <FiTarget className="w-4 h-4 mr-2 text-gray-400" />
                    <span className="text-gray-600">
                      Target: {subject.target_hours || 0}h
                    </span>
                  </div>

                  <div className="flex items-center">
                    <FiClock className="w-4 h-4 mr-2 text-gray-400" />
                    <span className="text-gray-600">
                      Studied: {formatTime(subject.totalMinutes || 0)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center">
                  <FiStar className="w-4 h-4 mr-2 text-gray-400" />
                  <span className="text-sm text-gray-600">
                    Focus: {(Number(subject.averageFocusScore) || 0).toFixed(1)}/10
                  </span>
                </div>

                {/* RESOURCES */}
                {subject.resources?.length > 0 && (
                  <div className="pt-3 border-t border-gray-200">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Resources</h4>

                    <div className="space-y-1">
                      {subject.resources.slice(0, 3).map((resource, idx) => (
                        <div key={idx} className="flex items-center justify-between text-sm">
                          <a
                            href={resource.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary-600 hover:text-primary-700 flex items-center"
                          >
                            <FiLink className="w-3 h-3 mr-1" />
                            {resource.title}
                          </a>

                          <button
                            onClick={() => handleDeleteResource(subject._id, resource._id)}
                            className="text-gray-400 hover:text-red-600"
                          >
                            <FiX className="w-3 h-3" />
                          </button>
                        </div>
                      ))}

                      {subject.resources.length > 3 && (
                        <p className="text-xs text-gray-500">
                          +{subject.resources.length - 3} more
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <button
                  onClick={() => openResourceModal(subject)}
                  className="w-full btn-outline text-sm flex items-center justify-center space-x-2"
                >
                  <FiPlus className="w-3 h-3" />
                  <span>Add Resource</span>
                </button>
              </div>
            </div>
          ))}

        </div>
      )}

      {/* Subject Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">

            <h2 className="text-xl font-bold mb-4">
              {editingSubject ? 'Edit Subject' : 'Create Subject'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">

              <div>
                <label className="label">Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="input"
                  required
                />
              </div>

              <div>
                <label className="label">Target Hours</label>
                <input
                  type="number"
                  value={formData.target_hours}
                  onChange={(e) => setFormData({ ...formData, target_hours: e.target.value })}
                  className="input"
                  min="0.5"
                  step="0.5"
                  required
                />
              </div>

              <div>
                <label className="label">Color</label>
                <div className="grid grid-cols-5 gap-2">
                  {colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setFormData({ ...formData, color })}
                      className={`w-8 h-8 rounded-lg border-2 ${
                        formData.color === color ? 'border-gray-900 scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex space-x-3 pt-4">
                <button type="button" onClick={closeModal} className="flex-1 btn-outline">
                  Cancel
                </button>

                <button type="submit" className="flex-1 btn-primary">
                  {editingSubject ? 'Update' : 'Create'}
                </button>
              </div>``

            </form>
          </div>
        </div>
      )}

      {/* Resource Modal */}
      {showResourceModal && (
        <div className="modal-overlay">
          <div className="modal-content">

            <h2 className="text-xl font-bold mb-4">
              Add Resource to {selectedSubject?.name}
            </h2>

            <form onSubmit={handleAddResource} className="space-y-4">

              <div>
                <label className="label">Type</label>
                <select
                  value={resourceForm.type}
                  onChange={(e) => setResourceForm({ ...resourceForm, type: e.target.value })}
                  className="input"
                >
                  <option value="link">Link</option>
                  <option value="file">File</option>
                  <option value="note">Note</option>
                </select>
              </div>

              <div>
                <label className="label">Title</label>
                <input
                  type="text"
                  value={resourceForm.title}
                  onChange={(e) => setResourceForm({ ...resourceForm, title: e.target.value })}
                  className="input"
                  required
                />
              </div>

              {resourceForm.type === 'link' && (
                <div>
                  <label className="label">URL</label>
                  <input
                    type="url"
                    value={resourceForm.url}
                    onChange={(e) => setResourceForm({ ...resourceForm, url: e.target.value })}
                    className="input"
                    required
                  />
                </div>
              )}

              <div className="flex space-x-3 pt-4">
                <button type="button" onClick={closeResourceModal} className="flex-1 btn-outline">
                  Cancel
                </button>
                <button type="submit" className="flex-1 btn-primary">
                  Add Resource
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Subjects;
