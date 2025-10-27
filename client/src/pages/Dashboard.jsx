import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dashboardAPI, todosAPI } from '../utils/api';
import { toast } from 'react-toastify';
import {
  UserGroupIcon,
  CalendarDaysIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';

const Dashboard = () => {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await dashboardAPI.getMetrics();
      setMetrics(response.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="spinner border-primary-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-2">Welcome to 123Peace Alumni Management System</p>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <MetricCard
          icon={UserGroupIcon}
          title="Total Alumni"
          value={metrics?.metrics.totalAlumni || 0}
          subtitle={`${metrics?.metrics.activeAlumni || 0} active`}
          color="bg-blue-500"
        />
        <MetricCard
          icon={CalendarDaysIcon}
          title="Total Events"
          value={metrics?.metrics.totalEvents || 0}
          subtitle={`${metrics?.metrics.upcomingEventsCount || 0} upcoming`}
          color="bg-green-500"
        />
        <MetricCard
          icon={DocumentTextIcon}
          title="Total Surveys"
          value={metrics?.metrics.totalSurveys || 0}
          subtitle="Active surveys"
          color="bg-purple-500"
        />
        <MetricCard
          icon={ExclamationTriangleIcon}
          title="Inactive Alumni"
          value={metrics?.metrics.inactiveAlumni || 0}
          subtitle="Not contacted in 1+ year"
          color="bg-orange-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Events */}
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Upcoming Events</h2>
          {metrics?.upcomingEvents && metrics.upcomingEvents.length > 0 ? (
            <div className="space-y-3">
              {metrics.upcomingEvents.map((event) => (
                <Link
                  key={event.id}
                  to={`/events/${event.id}`}
                  className="block p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="font-medium text-gray-900">{event.name}</div>
                  <div className="text-sm text-gray-600">
                    {new Date(event.startDate).toLocaleDateString()} •{' '}
                    {event._count.participants} participants
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">No upcoming events</p>
          )}
        </div>

        {/* Pending Todos */}
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Pending Tasks</h2>
          {metrics?.pendingTodos && metrics.pendingTodos.length > 0 ? (
            <div className="space-y-3">
              {metrics.pendingTodos.map((todo) => (
                <div key={todo.id} className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-medium text-gray-900">{todo.title}</div>
                      {todo.dueDate && (
                        <div className="text-sm text-gray-600">
                          Due: {new Date(todo.dueDate).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                    <span className={`badge badge-${getPriorityColor(todo.priority)}`}>
                      {todo.priority}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">No pending tasks</p>
          )}
          <Link
            to="/todos"
            className="block text-center text-primary-600 hover:text-primary-700 font-medium mt-4"
          >
            View all tasks →
          </Link>
        </div>
      </div>

      {/* Most Active Alumni */}
      {metrics?.mostActiveAlumni && metrics.mostActiveAlumni.length > 0 && (
        <div className="card mt-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Most Active Alumni (Past Year)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {metrics.mostActiveAlumni.slice(0, 6).map((alumni) => (
              <Link
                key={alumni.id}
                to={`/alumni/${alumni.id}`}
                className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="font-medium text-gray-900">{alumni.fullName}</div>
                <div className="text-sm text-gray-600">
                  {alumni._count.eventParticipations} events •{' '}
                  {alumni._count.surveyResponses} surveys
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const MetricCard = ({ icon: Icon, title, value, subtitle, color }) => {
  return (
    <div className="card">
      <div className="flex items-center">
        <div className={`p-3 rounded-lg ${color} bg-opacity-10`}>
          <Icon className={`w-8 h-8 ${color.replace('bg-', 'text-')}`} />
        </div>
        <div className="ml-4">
          <p className="text-sm text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          <p className="text-xs text-gray-500">{subtitle}</p>
        </div>
      </div>
    </div>
  );
};

const getPriorityColor = (priority) => {
  switch (priority) {
    case 'URGENT':
      return 'danger';
    case 'HIGH':
      return 'warning';
    case 'MEDIUM':
      return 'primary';
    case 'LOW':
      return 'gray';
    default:
      return 'gray';
  }
};

export default Dashboard;
