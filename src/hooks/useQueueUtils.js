// hooks/useQueueUtils.js
import { useMemo, useCallback } from 'react';
import { Chip } from '@mui/material';
import {
  Check as CheckIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { normalizeStatus } from '../utils/normStatus';

export const useQueueUtils = () => {
  // Функция рендера статуса
  const renderStatusChip = useCallback((status) => {
    const normalizedStatus = normalizeStatus(status);
    
    const statusConfig = {
      Queued: { color: 'warning', label: 'Ожидает' },
      Processing: { color: 'info', label: 'В процессе' },
      Completed: { color: 'success', label: 'Завершено' },
      Failed: { color: 'error', label: 'Провалено' },
      Paused: { color: 'default', label: 'На паузе' },
      Cancelled: { color: 'secondary', label: 'Отменено' },
      Unknown: { color: 'default', label: 'Неизвестно' }
    };
    
    const config = statusConfig[normalizedStatus] || statusConfig.Unknown;
    
    return <Chip label={config.label} size="small" color={config.color} />;
  }, []);

  // Функция получения цвета статуса процесса
  const getProcessStatusColor = useCallback((status) => {
    switch (status?.toLowerCase()) {
      case 'running': return 'success';
      case 'idle': return 'default';
      case 'paused': return 'warning';
      case 'error': return 'error';
      case 'stopped': return 'error';
      default: return 'default';
    }
  }, []);

  // Функция получения текста статуса процесса
  const getProcessStatusText = useCallback((status) => {
    switch (status?.toLowerCase()) {
      case 'running': return 'Запущен';
      case 'idle': return 'Остановлен';
      case 'paused': return 'Приостановлен';
      case 'error': return 'Ошибка';
      case 'stopped': return 'Остановлен';
      default: return status || 'Неизвестно';
    }
  }, []);

  // Функция получения цвета приоритета
  const getPriorityColor = useCallback((priority) => {
    switch (priority?.toLowerCase()) {
      case 'high': return 'error';
      case 'medium': return 'warning';
      case 'low': return 'success';
      case 'normal': return 'default';
      default: return 'default';
    }
  }, []);

  // Функция получения текста приоритета
  const getPriorityText = useCallback((priority) => {
    switch (priority?.toLowerCase()) {
      case 'high': return 'Высокий';
      case 'medium': return 'Средний';
      case 'low': return 'Низкий';
      case 'normal': return 'Обычный';
      default: return 'Обычный';
    }
  }, []);

  // Функция рендера булевых иконок
  const renderBooleanIcon = useCallback((value) => (
    value ? 
      <CheckIcon fontSize="small" color="success" /> : 
      <CloseIcon fontSize="small" color="error" />
  ), []);

  // Функция получения цвета кодека
  const getCodecColor = useCallback((codec) => {
    switch(codec) {
      case 'libsvtav1': return 'error';
      case 'libx264': return 'warning';
      case 'libx265': return 'primary';
      case 'libvpx-vp9': return 'success';
      default: return 'default';
    }
  }, []);

  // Форматирование даты и времени
  const formatDateTime = useCallback((dateString) => {
    if (!dateString) return 'Никогда';
    try {
      const date = new Date(dateString);
      return date.toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (err) {
      console.warn('Ошибка форматирования даты:', err);
      return 'Неверная дата';
    }
  }, []);

  // Форматирование относительного времени
  const formatRelativeTime = useCallback((time) => {
    if (!time) return '—';
    try {
      const date = new Date(time);
      const now = new Date();
      const diffMs = now - date;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return 'только что';
      if (diffMins < 60) return `${diffMins} мин назад`;
      if (diffHours < 24) return `${diffHours} ч назад`;
      return `${diffDays} д назад`;
    } catch (err) {
      console.warn('Ошибка форматирования относительного времени:', err);
      return '—';
    }
  }, []);

  // Расчет длительности
  const calculateDuration = useCallback((startTime, endTime) => {
    if (!startTime) return '—';
    try {
      const start = new Date(startTime);
      const end = endTime ? new Date(endTime) : new Date();
      const diffMs = end - start;
      
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      const diffSecs = Math.floor((diffMs % (1000 * 60)) / 1000);
      
      if (diffDays > 0) return `${diffDays}д ${diffHours}ч`;
      if (diffHours > 0) return `${diffHours}ч ${diffMins}м`;
      if (diffMins > 0) return `${diffMins}м ${diffSecs}с`;
      return `${diffSecs}с`;
    } catch (err) {
      console.warn('Ошибка расчета длительности:', err);
      return '—';
    }
  }, []);

  // Расчет прогресса
  const calculateProgress = useCallback((item) => {
    if (item.progress !== undefined && item.progress !== null) {
      return Math.min(100, Math.max(0, item.progress));
    }
    
    const status = normalizeStatus(item.status);
    switch (status) {
      case 'Completed': return 100;
      case 'Processing': return 50;
      case 'Queued': return 0;
      case 'Failed': return 0;
      case 'Paused': return item.progress || 0;
      default: return 0;
    }
  }, []);

  // Получение времени создания задачи
  const getTaskcreated_at = useCallback((task) => {
    // Пробуем разные возможные поля
    return task.created_at || 
           task.created_at || 
           task.started_at || 
           task.updated_at || 
           task.updated_at;
  }, []);

  // Получение приоритета задачи
  const getTaskPriority = useCallback((task) => {
    return task.priority || 'normal';
  }, []);

  return {
    renderStatusChip,
    getProcessStatusColor,
    getProcessStatusText,
    getPriorityColor,
    getPriorityText,
    renderBooleanIcon,
    getCodecColor,
    formatDateTime,
    formatRelativeTime,
    calculateDuration,
    calculateProgress,
    getTaskcreated_at,
    getTaskPriority,
  };
};