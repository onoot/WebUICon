// QueuePage.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNotification } from '../../contex/index';
import { useStorage } from '../../contex/index';
import { useQueueUtils } from '../../hooks/useQueueUtils';
import { 
  fetchQueue,
  deleteQueueItem, 
  updateQueueItem,
  startProcessing,
  stopProcessing,
  pauseProcessing,
  resumeProcessing,
  clearCompleted
} from '../../http/dashboard';
import CreateQueueModal from '../../ui/Modals/main/CreateQueueModal';
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  IconButton,
  Chip,
  Typography,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Tooltip,
  LinearProgress,
  Grid,
  Card,
  CardContent,
  Stack,
  alpha,
} from '@mui/material';
import {
  Add as AddIcon,
  PlayArrow as PlayIcon,
  Stop as StopIcon,
  Pause as PauseIcon,
  PlayCircleFilled as ResumeIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
  ClearAll as ClearAllIcon,
  PriorityHigh as PriorityIcon,
  PowerSettingsNew as PowerIcon,
} from '@mui/icons-material';
import { normalizeStatus } from '../../utils/normStatus';


const QueuePage = () => {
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [actionDialog, setActionDialog] = useState({ 
    open: false, 
    type: '', 
    itemId: null, 
    itemName: '' 
  });
  
  const { showNotification } = useNotification();
  const { user } = useStorage();
  
  
  const {
    renderStatusChip,
    getProcessStatusColor,
    getProcessStatusText,
    getPriorityColor,
    getPriorityText,
    formatDateTime,
    formatRelativeTime,
    calculateDuration,
    calculateProgress,
    getTaskcreated_at,
    getTaskPriority,
  } = useQueueUtils();
  
const MemoizedTableRow = React.memo(({ 
    item, 
    index, 
    getPresetName, 
    getCategoryName, 
    calculateProgress,
    formatDateTime,
    formatRelativeTime,
    calculateDuration,
    handleChangePriority,
    handleActionClick,
    handleResumeProcessing,
    renderStatusChip,
    getPriorityColor,
    getPriorityText,
    getTaskcreated_at,
    getTaskPriority,
  }) => {
    const presetName = getPresetName(item.preset);
    const categoryName = getCategoryName(item.preset);
    const progress = calculateProgress(item);
    const taskPriority = getTaskPriority(item);
    const taskcreated_at = getTaskcreated_at(item);
    
    return (
      <TableRow 
        hover
        sx={{ 
          '&:hover': { backgroundColor: 'action.hover' },
          bgcolor: item.status === 'processing' ? alpha('#00bcd4', 0.05) : 'inherit'
        }}
      >
        <TableCell>
          <Typography fontWeight="medium">
            {index + 1}
          </Typography>
        </TableCell>
        <TableCell>
          <Box>
            <Typography fontWeight="medium" noWrap>
              {item.name || item.input_path?.split('/').pop() || `Задача ${item.id}`}
            </Typography>
            
            <Typography variant="caption" color="text.secondary" display="block">
              Пресет: {presetName}
            </Typography>
            
            {categoryName && (
              <Typography variant="caption" color="text.secondary" display="block">
                Категория: {categoryName}
              </Typography>
            )}
            
            {item.rename_rule && (
              <Typography variant="caption" color="text.secondary" display="block">
                Переименование: {item.rename_rule.name || `Правило ID: ${item.rename_rule.id}`}
              </Typography>
            )}
            
            {item.preset?.video_codec && (
              <Typography variant="caption" color="text.secondary" display="block">
                Кодек: {item.preset.video_codec}
              </Typography>
            )}
          </Box>
        </TableCell>
        <TableCell>
          {renderStatusChip(item.status)}
        </TableCell>
        <TableCell width={200}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{ flexGrow: 1 }}>
              <LinearProgress 
                variant="determinate" 
                value={progress} 
                color={
                  item.status === 'failed' ? 'error' :
                  item.status === 'completed' ? 'success' : 'primary'
                }
              />
            </Box>
            <Typography variant="body2" color="text.secondary">
              {progress}%
            </Typography>
          </Box>
        </TableCell>
        <TableCell>
          <Chip 
            label={getPriorityText(taskPriority)} 
            size="small" 
            color={getPriorityColor(taskPriority)}
            variant="outlined"
          />
        </TableCell>
        <TableCell>
          <Box sx={{ display: 'flex', flexDirection: 'column' }}>
            <Typography variant="body2">
              {formatDateTime(taskcreated_at)}
            </Typography>
            {taskcreated_at && (
              <Typography variant="caption" color="text.secondary" display="block">
                {formatRelativeTime(taskcreated_at)}
              </Typography>
            )}
          </Box>
        </TableCell>
        <TableCell>
          <Typography variant="body2">
            {calculateDuration(item.startedAt || item.started_at, 
                              item.completedAt || item.completed_at)}
          </Typography>
        </TableCell>
        <TableCell align="center">
        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 0.5 }}>
          {/* <Tooltip title="Высокий приоритет">
            <IconButton
              size="small"
              color="error"
              onClick={() => handleChangePriority(item.id, 'high')}
              disabled={item.status === 'processing' || item.status === 'completed'}
            >
              <PriorityIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Средний приоритет">
            <IconButton
              size="small"
              color="warning"
              onClick={() => handleChangePriority(item.id,  'medium')}
              disabled={item.status === 'processing' || item.status === 'completed'}
            >
              <PriorityIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Низкий приоритет">
            <IconButton
              size="small"
              color="success"
              onClick={() => handleChangePriority(item.id, 'low')}
              disabled={item.status === 'processing' || item.status === 'completed'}
            >
              <PriorityIcon fontSize="small" />
            </IconButton>
          </Tooltip> */}

          <Tooltip title="Удалить">
            <IconButton
              size="small"
              color="error"
              onClick={() => handleActionClick('delete', item)}
              disabled={item.status === 'processing'}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          {item.status === 'paused' && (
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
        </Box>
      </TableCell>
    </TableRow>
  );
});
  const { tasks, queue_state } = queueData;
  const queueState = useMemo(() => queue_state || {}, [queue_state]);
  
  const stats = useMemo(() => {
    const normalizedTasks = tasks.map(task => ({
      ...task,
      normalizedStatus: normalizeStatus(task.status)
    }));

    return {
      total: tasks.length,
      pending: normalizedTasks.filter(item => item.normalizedStatus === 'Queued').length,
      processing: normalizedTasks.filter(item => item.normalizedStatus === 'Processing').length,
      completed: normalizedTasks.filter(item => item.normalizedStatus === 'Completed').length,
      failed: normalizedTasks.filter(item => item.normalizedStatus === 'Failed').length,
      cancelled: normalizedTasks.filter(item => item.normalizedStatus === 'Cancelled').length,
      paused: normalizedTasks.filter(item => item.normalizedStatus === 'Paused').length,
      successful_tasks: queueState.successful_tasks || 0,
      failed_tasks: queueState.failed_tasks || 0,
      total_processed: queueState.total_tasks_processed || 0,
    };
  }, [tasks, queueState]);

  const loadQueueData = useCallback(async () => {
    try {
      const data = await fetchQueue();
      
      setQueueData(prevData => {
        if (JSON.stringify(prevData.tasks) === JSON.stringify(data?.tasks) &&
            JSON.stringify(prevData.queue_state) === JSON.stringify(data?.queue_state)) {
          return prevData;
        }
        
        return data || { tasks: [], queue_state: {} };
      });
      
      setError('');
    } catch (err) {
      setError('Не удалось загрузить данные очереди');
      console.error('Ошибка загрузки данных очереди:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQueueData();
    const interval = setInterval(loadQueueData, 10000);
    return () => clearInterval(interval);
  }, [loadQueueData]);

  const handleStartProcessing = useCallback(async () => {
    try {
      await startProcessing();
      showNotification('success', 'Обработка очереди запущена');
      loadQueueData();
    } catch (err) {
      showNotification('error', 'Не удалось запустить обработку');
    }
  }, [loadQueueData, showNotification]);

  const handleStopProcessing = useCallback(async () => {
    try {
      await stopProcessing();
      showNotification('success', 'Обработка очереди остановлена');
      loadQueueData();
    } catch (err) {
      showNotification('error', 'Не удалось остановить обработку');
    }
  }, [loadQueueData, showNotification]);

  const handlePauseProcessing = useCallback(async () => {
    try {
      await pauseProcessing();
      showNotification('info', 'Обработка очереди приостановлена');
      loadQueueData();
    } catch (err) {
      showNotification('error', 'Не удалось приостановить обработку');
    }
  }, [loadQueueData, showNotification]);

  const handleResumeProcessing = useCallback(async () => {
    try {
      await resumeProcessing();
      showNotification('success', 'Обработка очереди возобновлена');
      loadQueueData();
    } catch (err) {
      showNotification('error', 'Не удалось возобновить обработку');
    }
  }, [loadQueueData, showNotification]);

  const handleClearCompleted = useCallback(async () => {
    try {
      await clearCompleted();
      showNotification('success', 'Завершенные задачи очищены');
      loadQueueData();
    } catch (err) {
      showNotification('error', 'Не удалось очистить завершенные задачи');
    }
  }, [loadQueueData, showNotification]);

  const handleDeleteItem = useCallback(async () => {
    try {
      await deleteQueueItem(actionDialog.itemId);
      showNotification('success', 'Задача удалена из очереди');
      setActionDialog({ open: false, type: '', itemId: null, itemName: '' });
      loadQueueData();
    } catch (err) {
      showNotification('error', 'Не удалось удалить задачу');
    }
  }, [actionDialog.itemId, loadQueueData, showNotification]);

  const handleChangePriority = useCallback(async (itemId, priority) => {
    try {
      await updateQueueItem(itemId, { priority });
      showNotification('success', 'Приоритет задачи изменен');
      loadQueueData();
    } catch (err) {
      showNotification('error', 'Не удалось изменить приоритет');
    }
  }, [loadQueueData, showNotification]);

  const handleQueueItemCreated = useCallback(() => {
    loadQueueData();
    showNotification('success', 'Задача добавлена в очередь');
  }, [loadQueueData, showNotification]);

  const handleActionClick = useCallback((type, item) => {
    setActionDialog({
      open: true,
      type,
      itemId: item.id,
      itemName: item.name || item.inputPath || 'Задача'
    });
  }, []);

  const getPresetName = useCallback((preset) => {
    if (!preset) return '—';
    if (typeof preset === 'string') return preset;
    if (preset.name) return preset.name;
    if (preset.id) return `Пресет ID: ${preset.id}`;
    return '—';
  }, []);

  const getCategoryName = useCallback((preset) => {
    if (!preset || !preset.category) return '';
    
    if (typeof preset.category === 'string') {
      return preset.category;
    }
    
    if (preset.category.name) {
      return preset.category.name;
    }
    
    return '';
  }, []);

  const renderTableRows = useMemo(() => 
    tasks.map((item, index) => (
      <MemoizedTableRow
        key={`${item.id}-${item.updated_at || item.updated_at || index}`}
        item={item}
        index={index}
        getPresetName={getPresetName}
        getCategoryName={getCategoryName}
        calculateProgress={calculateProgress}
        formatDateTime={formatDateTime}
        formatRelativeTime={formatRelativeTime}
        calculateDuration={calculateDuration}
        handleChangePriority={handleChangePriority}
        handleActionClick={handleActionClick}
        handleResumeProcessing={handleResumeProcessing}
        renderStatusChip={renderStatusChip}
        getPriorityColor={getPriorityColor}
        getPriorityText={getPriorityText}
        getTaskcreated_at={getTaskcreated_at}
        getTaskPriority={getTaskPriority}
      />
    )), 
    [tasks, getPresetName, getCategoryName, calculateProgress, 
     formatDateTime, formatRelativeTime, calculateDuration, 
     handleChangePriority, handleActionClick, handleResumeProcessing,
     renderStatusChip, getPriorityColor, getPriorityText, 
     getTaskcreated_at, getTaskPriority]
  );

  return (
    <Box>
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'stretch', md: 'center' },
          gap: { xs: 2, md: 1 },
          mb: 3
        }}>
          <Typography variant="h4" fontWeight="bold">
            Выполнить
          </Typography>
          <Box sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            gap: 1
          }}>
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={loadQueueData}
              disabled={loading}
            >
              Обновить
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setShowCreateModal(true)}
            >
              Добавить
            </Button>
          </Box>
        </Box>

        {/* Статус очереди */}
        <Paper variant="outlined" sx={{ p: 2, mb: 3, bgcolor: 'background.default' }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={6} md={3}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <PowerIcon 
                  fontSize="small" 
                  color={queueState.is_running ? "success" : "disabled"} 
                />
                <Typography variant="subtitle2">
                  Состояние:
                </Typography>
                <Chip
                  label={getProcessStatusText(queueState.process_status)}
                  size="small"
                  color={getProcessStatusColor(queueState.process_status)}
                  variant={queueState.is_running ? "filled" : "outlined"}
                />
              </Box>
            </Grid>
            
            <Grid item xs={12} sm={6} md={3}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="subtitle2">
                  Интервал: {queueState.current_interval ? `${queueState.current_interval / 1000} сек` : '—'}
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </Paper>

        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Button
              fullWidth
              variant="contained"
              color="success"
              startIcon={<PlayIcon />}
              onClick={handleStartProcessing}
              disabled={queueState.is_running}
            >
              Запустить
            </Button>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Button
              fullWidth
              variant="contained"
              color="error"
              startIcon={<StopIcon />}
              onClick={handleStopProcessing}
              disabled={!queueState.is_running}
            >
              Остановить
            </Button>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Button
              fullWidth
              variant="contained"
              color="secondary"
              startIcon={<ClearAllIcon />}
              onClick={handleClearCompleted}
              disabled={stats.completed === 0}
            >
              Очистить завершенные
            </Button>
          </Grid>
        </Grid>

        {/* Статистика */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={6} sm={3}>
            <Card sx={{ bgcolor: alpha('#2196f3', 0.1) }}>
              <CardContent sx={{ p: 2 }}>
                <Typography color="text.secondary" variant="caption" display="block">
                  Всего задач
                </Typography>
                <Typography variant="h6" fontWeight="bold">
                  {stats.total}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card sx={{ bgcolor: alpha('#ff9800', 0.1) }}>
              <CardContent sx={{ p: 2 }}>
                <Typography color="text.secondary" variant="caption" display="block">
                  Ожидает
                </Typography>
                <Typography variant="h6" fontWeight="bold">
                  {stats.pending}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card sx={{ bgcolor: alpha('#00bcd4', 0.1) }}>
              <CardContent sx={{ p: 2 }}>
                <Typography color="text.secondary" variant="caption" display="block">
                  В процессе
                </Typography>
                <Typography variant="h6" fontWeight="bold">
                  {stats.processing}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card sx={{ bgcolor: alpha('#4caf50', 0.1) }}>
              <CardContent sx={{ p: 2 }}>
                <Typography color="text.secondary" variant="caption" display="block">
                  Завершено
                </Typography>
                <Typography variant="h6" fontWeight="bold">
                  {stats.completed}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card sx={{ bgcolor: alpha('#f44336', 0.1) }}>
              <CardContent sx={{ p: 2 }}>
                <Typography color="text.secondary" variant="caption" display="block">
                  Провалено
                </Typography>
                <Typography variant="h6" fontWeight="bold">
                  {stats.failed}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Paper>

      <Paper sx={{ width: '100%', overflow: 'hidden' }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error" sx={{ m: 2 }}>
            {error}
          </Alert>
        ) : tasks.length === 0 ? (
          <Alert severity="info" sx={{ m: 2 }}>
            Очередь пуста. Добавьте новую задачу.
          </Alert>
        ) : (
          <TableContainer sx={{ maxHeight: 600 }}>
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold' }}>#</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Задача</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Статус</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Прогресс</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Приоритет</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Время старта</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Длительность</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>Действия</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {renderTableRows}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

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
            onClick={actionDialog.type === 'delete' ? handleDeleteItem : null}
            color="error" 
            variant="contained"
            autoFocus
          >
            {actionDialog.type === 'delete' ? 'Удалить' : 'Подтвердить'}
          </Button>
        </DialogActions>
      </Dialog>

      <CreateQueueModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={handleQueueItemCreated}
      />
    </Box>
  );
};

export default QueuePage;