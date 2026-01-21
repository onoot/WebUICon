// client/src/pages/main/Main.jsx
import React, { useState, useEffect } from 'react';
import { useNotification } from '../../contex';
import { useQueueUtils } from '../../hooks/useQueueUtils';
import { 
  fetchWatcher, 
  fetchQueue, 
  fetchPresets,
  startProcessing,
  stopProcessing,
  pauseProcessing,
  resumeProcessing,
  clearCompleted,
  deleteQueueItem,
  updateQueueItem
} from '../../http/dashboard';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Box,
  Typography,
  LinearProgress,
  Chip,
  IconButton,
  Tooltip,
  Button,
  Stack,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Card,
  CardContent,
  alpha,
} from '@mui/material';
import {
  Add as AddIcon,
  Check as CheckIcon,
  Close as CloseIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  ContentCopy as CopyIcon,
  PlayArrow as PlayArrowIcon,
  Folder as FolderIcon,
  Output as OutputIcon,
  Refresh as RefreshIcon,
  Stop as StopIcon,
  ClearAll as ClearAllIcon,
  PriorityHigh as PriorityIcon,
  PlayCircleFilled as ResumeIcon,
  PowerSettingsNew as PowerIcon,
  AccessTime as AccessTimeIcon,
  PlayCircleOutline as PlayIcon,
  PauseCircleOutline as PauseIcon,
} from '@mui/icons-material';

import CreateWatcherModal from '../../ui/Modals/main/CreateWatcherModal';
import CreateQueueModal from '../../ui/Modals/main/CreateQueueModal';
import CreatePresetModal from '../../ui/Modals/main/CreatePresetModal';

const Main = () => {
  const { showNotification } = useNotification();
  
   const {
    renderStatusChip,
    getProcessStatusColor,
    getProcessStatusText,
    getPriorityColor,
    getPriorityText,
    getCodecColor,
    formatDateTime,
    formatRelativeTime,
    calculateDuration,
    calculateProgress,
    getTaskcreated_at,
    getTaskPriority,
  } = useQueueUtils();

  const [watcherData, setWatcherData] = useState([]);
  const [queueData, setQueueData] = useState({
    tasks: [],
    queue_state: {
      id: 1,
      is_running: false,
      current_interval: 10000,
      restart_position: 0,
      process_status: 'idle',
      error_count: 0,
      last_success_at: null,
      last_error: null,
      last_checkpoint: null,
      total_tasks_processed: 0,
      successful_tasks: 0,
      failed_tasks: 0,
      created_at: null,
      updated_at: null
    }
  });
  const [presetsData, setPresetsData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState(null);
  const [actionDialog, setActionDialog] = useState({ 
    open: false, 
    type: '', 
    itemId: null, 
    itemName: '' 
  });

  const [openWatcherModal, setOpenWatcherModal] = useState(false);
  const [openQueueModal, setOpenQueueModal] = useState(false);
  const [openPresetModal, setOpenPresetModal] = useState(false);
  const [openEditPresetModal, setOpenEditPresetModal] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [watcherRes, queueRes, presetsRes] = await Promise.all([
        fetchWatcher(),
        fetchQueue(),
        fetchPresets(),
      ]);
      setWatcherData(watcherRes);
      
      if (queueRes && Array.isArray(queueRes.tasks)) {
        setQueueData({
          tasks: queueRes.tasks || [],
          queue_state: queueRes.queue_state || {
            id: 1,
            is_running: false,
            current_interval: 10000,
            restart_position: 0,
            process_status: 'idle',
            error_count: 0,
            last_success_at: null,
            last_error: null,
            last_checkpoint: null,
            total_tasks_processed: 0,
            successful_tasks: 0,
            failed_tasks: 0,
            created_at: null,
            updated_at: null
          }
        });
      } else {
        console.log('Unexpected queue response format:', queueRes);
        setQueueData({
          tasks: [],
          queue_state: {
            is_running: false,
            process_status: 'idle'
          }
        });
      }
      
      setPresetsData(presetsRes);
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || 'Ошибка загрузки';
      showNotification('error', `Не удалось загрузить данные: ${msg}`);
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleCreate = () => {
    loadData();
  };

  const handleEditPreset = (preset) => {
    setSelectedPreset(preset);
    setOpenEditPresetModal(true);
  };

  const handleStartProcessing = async () => {
    try {
      await startProcessing();
      showNotification('success', 'Обработка очереди запущена');
      loadData();
    } catch (err) {
      showNotification('error', 'Не удалось запустить обработку');
    }
  };

  const handleStopProcessing = async () => {
    try {
      await stopProcessing();
      showNotification('success', 'Обработка очереди остановлена');
      loadData();
    } catch (err) {
      showNotification('error', 'Не удалось остановить обработку');
    }
  };

  const handlePauseProcessing = async () => {
    try {
      await pauseProcessing();
      showNotification('info', 'Обработка очереди приостановлена');
      loadData();
    } catch (err) {
      showNotification('error', 'Не удалось приостановить обработку');
    }
  };

  const handleResumeProcessing = async () => {
    try {
      await resumeProcessing();
      showNotification('success', 'Обработка очереди возобновлена');
      loadData();
    } catch (err) {
      showNotification('error', 'Не удалось возобновить обработку');
    }
  };

  const handleClearCompleted = async () => {
    try {
      await clearCompleted();
      showNotification('success', 'Завершенные задачи очищены');
      loadData();
    } catch (err) {
      showNotification('error', 'Не удалось очистить завершенные задачи');
    }
  };

  const handleDeleteQueueItem = async () => {
    try {
      await deleteQueueItem(actionDialog.itemId);
      showNotification('success', 'Задача удалена из очереди');
      setActionDialog({ open: false, type: '', itemId: null, itemName: '' });
      loadData();
    } catch (err) {
      showNotification('error', 'Не удалось удалить задачу');
    }
  };

  const handleChangePriority = async (itemId, priority) => {
    try {
      await updateQueueItem(itemId, { priority });
      showNotification('success', 'Приоритет задачи изменен');
      loadData();
    } catch (err) {
      showNotification('error', 'Не удалось изменить приоритет');
    }
  };

  const handleActionClick = (type, item) => {
    setActionDialog({
      open: true,
      type,
      itemId: item.id,
      itemName: item.name || item.inputPath || item.input_path || 'Задача'
    });
  };

  const generateFfmpegCommand = (preset) => {
    let command = 'ffmpeg -i input.mp4 ';
    
    if (preset.include_video) {
      command += `-c:v ${preset.video_codec || 'libsvtav1'} `;
      command += `-preset ${preset.preset || 6} `;
      command += `-crf ${preset.crf || 28} `;
      command += `-g ${preset.gop || 48} `;
      command += `-pix_fmt ${preset.pix_fmt || 'yuv420p'} `;
      
      if (preset.video_codec === 'libsvtav1') {
        command += `${preset.svtav1_tune || '-svtav1-params tune=0'} `;
        if (preset.film_grain > 0) {
          command += `-svtav1-params film-grain=${preset.film_grain} `;
        }
      }
    } else {
      command += '-vn ';
    }
    
    if (preset.include_audio) {
      command += `-c:a ${preset.audio_codec || 'copy'} `;
    } else {
      command += '-an ';
    }
    
    if (preset.include_subtitles) {
      command += `-c:s ${preset.subtitle_codec || 'copy'} `;
    } else {
      command += '-sn ';
    }
    
    if (preset.additional_params) {
      try {
        const params = JSON.parse(preset.additional_params);
        Object.entries(params).forEach(([key, value]) => {
          if (key === 'extra_params') {
            command += `${value} `;
          } else {
            command += `-${key} ${value} `;
          }
        });
      } catch (err) {
        command += `${preset.additional_params} `;
      }
    }
    
    command += 'output.mp4';
    return command;
  };

  const handleCopyCommand = (preset) => {
    const command = generateFfmpegCommand(preset);
    navigator.clipboard.writeText(command);
    showNotification('success', 'Команда скопирована в буфер обмена');
  };

  const handleToggleWatcherStatus = async (watcher) => {
    try {
      const newStatus = watcher.status === 'active' ? 'paused' : 'active';
      showNotification('info', `Функция смены статуса в разработке. Новый статус: ${newStatus}`);
      setWatcherData(prev => prev.map(w => 
        w.id === watcher.id ? { ...w, status: newStatus } : w
      ));
    } catch (err) {
      showNotification('error', 'Не удалось изменить статус');
    }
  };

  const handleDeleteWatcher = async (watcher) => {
    if (window.confirm(`Удалить наблюдателя за папкой "${watcher.watch_dir}"?`)) {
      try {
        showNotification('info', 'Функция удаления в разработке');
        setWatcherData(prev => prev.filter(w => w.id !== watcher.id));
      } catch (err) {
        showNotification('error', 'Не удалось удалить наблюдателя');
      }
    }
  };

  const renderBooleanIcon = (value) => (
    value ? 
      <CheckIcon fontSize="small" color="success" /> : 
      <CloseIcon fontSize="small" color="error" />
  );

  const renderRules = (rules) => {
    if (!rules || rules.trim() === '') return 'Нет правил';
    
    try {
      if (rules.startsWith('{') || rules.startsWith('[')) {
        const parsed = JSON.parse(rules);
        return (
          <Box sx={{ maxWidth: 200 }}>
            <Typography variant="caption" component="div">
              {Object.entries(parsed).map(([key, value]) => (
                <div key={key}>
                  <strong>{key}:</strong> {JSON.stringify(value)}
                </div>
              ))}
            </Typography>
          </Box>
        );
      }
      
      return (
        <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
          {rules.length > 50 ? `${rules.substring(0, 47)}...` : rules}
        </Typography>
      );
    } catch (err) {
      return (
        <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
          {rules.length > 50 ? `${rules.substring(0, 47)}...` : rules}
        </Typography>
      );
    }
  };

  const { tasks, queue_state } = queueData;
  const queueState = queue_state || {};
  
  const stats = {
    total: tasks?.length || 0,
    pending: tasks?.filter(item => 
      item.status === 'Queued' || item.status === 'queued'
    ).length || 0,
    processing: tasks?.filter(item => 
      item.status === 'Processing' || item.status === 'processing'
    ).length || 0,
    completed: tasks?.filter(item => 
      item.status === 'Completed' || item.status === 'completed'
    ).length || 0,
    failed: tasks?.filter(item => 
      item.status === 'Failed' || item.status === 'failed'
    ).length || 0,
    successful_tasks: queueState.successful_tasks || 0,
    failed_tasks: queueState.failed_tasks || 0,
    total_processed: queueState.total_tasks_processed || 0,
  };
  
    return (
    <div className="row gx-5 mb-2 fade-in-scale">
      
      {/* Статус и управление очередью - этот блок остается без изменений */}
      
      {/* Очередь обработки - обновляем таблицу */}
      <div className="col-12 col-xl-12 mt-4 d-flex flex-column">
        <div className="card card-plain h-100 d-flex flex-column card-hover">
          <div className="card-header pb-0 p-3 d-flex justify-content-between align-items-center">
            <h6 className="mb-0">Очередь обработки</h6>
            <Tooltip title="Добавить задачу">
              <IconButton
                size="small"
                onClick={() => setOpenQueueModal(true)}
                sx={{ color: 'primary.main' }}
              >
                <AddIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </div>
          <div className="card-body p-3 position-relative flex-grow-1">
            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                <CircularProgress />
              </Box>
            ) : !tasks || tasks.length === 0 ? (
              <Alert severity="info">
                Очередь пуста. Добавьте новую задачу.
              </Alert>
            ) : (
              <TableContainer component={Paper} elevation={0} sx={{ borderRadius: 2, maxHeight: 400 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell>№</TableCell>
                      <TableCell>Задача</TableCell>
                      <TableCell>Статус</TableCell>
                      <TableCell>Прогресс</TableCell>
                      <TableCell>Приоритет</TableCell>
                      <TableCell>Время старта</TableCell>
                      <TableCell>Длительность</TableCell>
                      <TableCell align="center">Действия</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {tasks.slice(0, 10).map((item, idx) => { 
                      const taskPriority = getTaskPriority(item);
                      const taskcreated_at = getTaskcreated_at(item);
                      
                      return (
                        <TableRow 
                          key={item.id} 
                          hover
                          sx={{ 
                            bgcolor: item.status?.toLowerCase() === 'processing' ? alpha('#00bcd4', 0.05) : 'inherit'
                          }}
                        >
                          <TableCell>{idx + 1}</TableCell>
                          <TableCell>
                            <Box sx={{ maxWidth: 200 }}>
                              <Typography fontWeight="medium" noWrap>
                                {item.input_path?.split('/').pop() || `Задача ${item.id}`}
                              </Typography>
                              
                              <Typography variant="caption" color="text.secondary" display="block">
                                Пресет: {item.preset?.name || '—'}
                              </Typography>
                              
                              {item.preset?.category && (
                                <Typography variant="caption" color="text.secondary" display="block">
                                  Категория: {item.preset.category.name || item.preset.category}
                                </Typography>
                              )}
                              
                              {item.rename_rule?.name && (
                                <Typography variant="caption" color="text.secondary" display="block">
                                  Переименование: {item.rename_rule.name}
                                </Typography>
                              )}
                            </Box>
                          </TableCell>
                          <TableCell>
                            {renderStatusChip(item.status)}
                          </TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <LinearProgress
                                variant="determinate"
                                value={calculateProgress(item)}
                                sx={{ width: 80, height: 6, borderRadius: 3 }}
                                color={
                                  item.status?.toLowerCase() === 'failed' ? 'error' :
                                  item.status?.toLowerCase() === 'completed' ? 'success' : 'primary'
                                }
                              />
                              <Typography variant="body2" sx={{ minWidth: 40 }}>
                                {calculateProgress(item)}%
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Chip 
                              label={getPriorityText(taskPriority)} 
                              size="small" 
                              color={getPriorityColor(taskPriority)}
                              variant="outlined"
                              tooltip={`Приоритет: ${taskPriority}`}
                            />
                          </TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                              <Typography variant="caption" color="text.secondary">
                                {formatDateTime(taskcreated_at)}
                              </Typography>
                              {taskcreated_at && (
                                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                                  {formatRelativeTime(taskcreated_at)}
                                </Typography>
                              )}
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption">
                              {calculateDuration(item.started_at, item.completed_at)}
                            </Typography>
                          </TableCell>
                          <TableCell align="center">
                            <Stack direction="row" spacing={0.5} justifyContent="center">
                              {/* <Tooltip title="Высокий приоритет">
                                <IconButton
                                  size="small"
                                  color="error"
                                  onClick={() => handleChangePriority(item.id, 2)}
                                  disabled={item.status?.toLowerCase() === 'processing' || 
                                           item.status?.toLowerCase() === 'completed'}
                                >
                                  <PriorityIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Средний приоритет">
                                <IconButton
                                  size="small"
                                  color="warning"
                                  onClick={() => handleChangePriority(item.id, 1)}
                                  disabled={item.status?.toLowerCase() === 'processing' || 
                                           item.status?.toLowerCase() === 'completed'}
                                >
                                  <PriorityIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Низкий приоритет">
                                <IconButton
                                  size="small"
                                  color="success"
                                  onClick={() => handleChangePriority(item.id, 0)}
                                  disabled={item.status?.toLowerCase() === 'processing' || 
                                           item.status?.toLowerCase() === 'completed'}
                                >
                                  <PriorityIcon fontSize="small" />
                                </IconButton>
                              </Tooltip> */}

                              <Tooltip title="Удалить">
                                <IconButton
                                  size="small"
                                  color="error"
                                  onClick={() => handleActionClick('delete', item)}
                                  disabled={item.status?.toLowerCase() === 'processing'}
                                >
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>

                              {item.status?.toLowerCase() === 'paused' && (
                                <Tooltip title="Возобновить">
                                  <IconButton
                                    size="small"
                                    color="primary"
                                    onClick={() => handleResumeProcessing()}
                                  >
                                    <ResumeIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              )}
                            </Stack>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
            {tasks && tasks.length > 10 && (
              <Box sx={{ mt: 2, textAlign: 'center' }}>
                <Typography variant="caption" color="text.secondary">
                  Показано 10 из {tasks.length} задач. Для просмотра всех задач перейдите в раздел "Выполнить".
                </Typography>
              </Box>
            )}
          </div>
        </div>
      </div>

      <div className="col-12 col-xl-12 d-flex flex-column mt-4">
        {/* Мониторинг папок */}
        <div className="card card-plain mb-4 h-100">
          <div className="card-header pb-0 p-3 d-flex justify-content-between align-items-center">
            <h5 className="mb-0">Наблюдатели за папками</h5>
            <Tooltip title="Добавить наблюдателя">
              <IconButton
                size="small"
                onClick={() => setOpenWatcherModal(true)}
                sx={{ color: 'primary.main' }}
              >
                <AddIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </div>
          <div className="card-body p-3">
            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                <CircularProgress />
              </Box>
            ) : (
              <TableContainer component={Paper} elevation={0} sx={{ borderRadius: 2, maxHeight: 400 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell>ID</TableCell>
                      <TableCell>Исходная папка</TableCell>
                      <TableCell>Папка назначения</TableCell>
                      <TableCell>Пресет</TableCell>
                      <TableCell>Правила</TableCell>
                      <TableCell>Статус</TableCell>
                      <TableCell>Последняя проверка</TableCell>
                      <TableCell align="center">Действия</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {watcherData.length > 0 ? (
                      watcherData.map((watcher) => (
                        <TableRow key={watcher.id} hover>
                          <TableCell>{watcher.id}</TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <FolderIcon fontSize="small" color="action" />
                              <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                                {watcher.watch_dir}
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <OutputIcon fontSize="small" color="action" />
                              <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                                {watcher.output_dir}
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell>
                            {watcher.Preset ? (
                              <Box>
                                <Chip 
                                  label={watcher.Preset.name} 
                                  size="small" 
                                  color="primary"
                                  variant="outlined"
                                />
                                <Typography variant="caption" color="text.secondary" display="block">
                                  {watcher.Preset.video_codec}
                                </Typography>
                              </Box>
                            ) : (
                              <Typography variant="body2" color="text.secondary">
                                Без пресета
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell>
                            {renderRules(watcher.rules)}
                          </TableCell>
                          <TableCell>
                            {renderStatusChip(watcher.status)}
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption" color="text.secondary">
                              {formatDateTime(watcher.last_checked)}
                            </Typography>
                          </TableCell>
                          <TableCell align="center">
                            <Stack direction="row" spacing={0.5} justifyContent="center">
                              <Tooltip title={watcher.status === 'active' ? 'Приостановить' : 'Активировать'}>
                                <IconButton
                                  size="small"
                                  color={watcher.status === 'active' ? 'warning' : 'success'}
                                  onClick={() => handleToggleWatcherStatus(watcher)}
                                >
                                  {watcher.status === 'active' ? <PauseIcon /> : <PlayIcon />}
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Редактировать">
                                <IconButton
                                  size="small"
                                  color="primary"
                                  onClick={() => {
                                    showNotification('info', 'Функция редактирования в разработке');
                                  }}
                                >
                                  <EditIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Удалить">
                                <IconButton
                                  size="small"
                                  color="error"
                                  onClick={() => handleDeleteWatcher(watcher)}
                                >
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </Stack>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={8} align="center" sx={{ color: 'text.secondary' }}>
                          Нет настроенных наблюдателей
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
            
            {/* Сводная информация о наблюдателях */}
            {watcherData.length > 0 && (
              <Box sx={{ mt: 3, pt: 2, borderTop: 1, borderColor: 'divider' }}>
                <Typography variant="subtitle2" gutterBottom>
                  Сводка по наблюдателям:
                </Typography>
                <Stack direction="row" spacing={2} flexWrap="wrap">
                  <Chip 
                    label={`Всего: ${watcherData.length}`} 
                    size="small" 
                    variant="outlined" 
                  />
                  <Chip 
                    label={`Активные: ${watcherData.filter(w => w.status === 'active').length}`} 
                    size="small" 
                    color="success"
                    variant="outlined"
                  />
                  <Chip 
                    label={`На паузе: ${watcherData.filter(w => w.status === 'paused').length}`} 
                    size="small" 
                    color="warning"
                    variant="outlined"
                  />
                  <Chip 
                    label={`С пресетами: ${watcherData.filter(w => w.Preset).length}`} 
                    size="small" 
                    color="info"
                    variant="outlined"
                  />
                </Stack>
              </Box>
            )}
          </div>
        </div>

        {/* Пресеты FFmpeg */}
        <div className="card card-plain h-100">
          <div className="card-header pb-0 p-3 d-flex justify-content-between align-items-center">
            <h5 className="mb-0">Пресеты FFmpeg</h5>
            <Tooltip title="Добавить пресет">
              <IconButton
                size="small"
                onClick={() => setOpenPresetModal(true)}
                sx={{ color: 'primary.main' }}
              >
                <AddIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </div>
          <div className="card-body p-3">
            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                <CircularProgress />
              </Box>
            ) : presetsData.length > 0 ? (
              <TableContainer component={Paper} elevation={0} sx={{ borderRadius: 2, maxHeight: 400 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell>ID</TableCell>
                      <TableCell>Название</TableCell>
                      <TableCell>Категория</TableCell>
                      <TableCell>Видео кодек</TableCell>
                      <TableCell>Preset</TableCell>
                      <TableCell>CRF</TableCell>
                      <TableCell>Вкл. видео</TableCell>
                      <TableCell>Вкл. аудио</TableCell>
                      <TableCell align="center">Действия</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {presetsData.map((preset) => (
                      <TableRow key={preset.id} hover>
                        <TableCell>{preset.id}</TableCell>
                        <TableCell>
                          <Typography fontWeight="medium">
                            {preset.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {preset.Category?.description || 'Без описания'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip 
                            label={preset.Category?.name || 'Без категории'} 
                            size="small" 
                            variant="outlined"
                            color="primary"
                          />
                        </TableCell>
                        <TableCell>
                          <Chip 
                            label={preset.video_codec} 
                            size="small" 
                            color={getCodecColor(preset.video_codec)}
                          />
                        </TableCell>
                        <TableCell>
                          <Chip 
                            label={preset.preset} 
                            size="small" 
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell>
                          <Chip 
                            label={`CRF: ${preset.crf}`} 
                            size="small" 
                            color="info"
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell align="center">
                          {renderBooleanIcon(preset.include_video)}
                        </TableCell>
                        <TableCell align="center">
                          {renderBooleanIcon(preset.include_audio)}
                        </TableCell>
                        <TableCell align="center">
                          <Stack direction="row" spacing={0.5} justifyContent="center">
                            <Tooltip title="Копировать команду">
                              <IconButton
                                size="small"
                                color="default"
                                onClick={() => handleCopyCommand(preset)}
                              >
                                <CopyIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Редактировать">
                              <IconButton
                                size="small"
                                color="warning"
                                onClick={() => handleEditPreset(preset)}
                              >
                                <EditIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Удалить">
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => {
                                  if (window.confirm(`Удалить пресет "${preset.name}"?`)) {
                                    showNotification('info', 'Функция удаления в разработке');
                                  }
                                }}
                              >
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Alert severity="info">
                Нет доступных пресетов. Создайте первый пресет для начала работы.
              </Alert>
            )}
            
            {/* Сводная информация о пресетах */}
            {presetsData.length > 0 && (
              <Box sx={{ mt: 3, pt: 2, borderTop: 1, borderColor: 'divider' }}>
                <Typography variant="subtitle2" gutterBottom>
                  Сводка по пресетам:
                </Typography>
                <Stack direction="row" spacing={2} flexWrap="wrap">
                  <Chip 
                    label={`Всего: ${presetsData.length}`} 
                    size="small" 
                    variant="outlined" 
                  />
                  <Chip 
                    label={`Видео: ${presetsData.filter(p => p.include_video).length}`} 
                    size="small" 
                    color="success"
                    variant="outlined"
                  />
                  <Chip 
                    label={`Аудио: ${presetsData.filter(p => p.include_audio).length}`} 
                    size="small" 
                    color="info"
                    variant="outlined"
                  />
                  <Chip 
                    label={`AV1: ${presetsData.filter(p => p.video_codec === 'libsvtav1').length}`} 
                    size="small" 
                    color="error"
                    variant="outlined"
                  />
                  <Chip 
                    label={`H.264: ${presetsData.filter(p => p.video_codec === 'libx264').length}`} 
                    size="small" 
                    color="warning"
                    variant="outlined"
                  />
                </Stack>
              </Box>
            )}
          </div>
        </div>
      </div>

      {/* Диалоги */}
      <Dialog
        open={actionDialog.open}
        onClose={() => setActionDialog({ open: false, type: '', itemId: null, itemName: '' })}
      >
        <DialogTitle>
          {actionDialog.type === 'delete' ? 'Подтверждение удаления' : 'Подтверждение действия'}
        </DialogTitle>
        <DialogContent>
          <Typography>
            {actionDialog.type === 'delete' && (
              <>Вы уверены, что хотите удалить задачу <strong>{actionDialog.itemName}</strong> из очереди?</>
            )}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {actionDialog.type === 'delete' && 'Это действие нельзя отменить.'}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setActionDialog({ open: false, type: '', itemId: null, itemName: '' })}>
            Отмена
          </Button>
          <Button 
            onClick={actionDialog.type === 'delete' ? handleDeleteQueueItem : null}
            color="error" 
            variant="contained"
            autoFocus
          >
            {actionDialog.type === 'delete' ? 'Удалить' : 'Подтвердить'}
          </Button>
        </DialogActions>
      </Dialog>

     <div className='ml-md-2'>
       <CreateWatcherModal
        isOpen={openWatcherModal}
        onClose={() => setOpenWatcherModal(false)}
        onCreated={handleCreate}
      />
      <CreateQueueModal
        isOpen={openQueueModal}
        onClose={() => setOpenQueueModal(false)}
        onCreated={handleCreate}
      />
      <CreatePresetModal
        isOpen={openPresetModal}
        onClose={() => setOpenPresetModal(false)}
        onCreated={handleCreate}
      />
      
      {selectedPreset && (
        <CreatePresetModal
          isOpen={openEditPresetModal}
          onClose={() => {
            setOpenEditPresetModal(false);
            setSelectedPreset(null);
          }}
          onUpdated={handleCreate}
          preset={selectedPreset}
        />
      )}
     </div>
    </div>
  );
};

export default Main;