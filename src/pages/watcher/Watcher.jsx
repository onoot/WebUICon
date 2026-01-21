import React, { useState, useEffect } from 'react';
import { useNotification, useStorage } from '../../contex/index';
import { 
  fetchWatcher, 
  deleteWatcher,
  updateWatcher,
  createWatcher
} from '../../http/dashboard';
import CreateWatcherModal from '../../ui/Modals/main/CreateWatcherModal';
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
  Switch,
  Grid,
  Card,
  CardContent,
  alpha,
  Badge,
  LinearProgress,
  Collapse,
  Link,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
  PlayArrow as PlayIcon,
  Stop as StopIcon,
  Visibility as ViewIcon,
  Folder as FolderIcon,
  Settings as SettingsIcon,
  Videocam as VideoIcon,
  Code as CodeIcon,
  CheckCircle as SuccessIcon,
  Error as ErrorIcon,
  ExpandMore,
  ExpandLess,
  FolderOpen,
  FolderSpecial,
  Extension as ExtensionIcon,
} from '@mui/icons-material';

const WatchersPage = () => {
  const [watchers, setWatchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingWatcher, setEditingWatcher] = useState(null);
  const [actionDialog, setActionDialog] = useState({ 
    open: false, 
    type: '', 
    watcherId: null, 
    watcherName: '' 
  });
  const [expandedRows, setExpandedRows] = useState({});
  
  const { showNotification } = useNotification();
  const { user } = useStorage();

  const loadWatchers = async () => {
    setLoading(true);
    try {
      const data = await fetchWatcher();
      const formattedData = (data || []).map(watcher => ({
        ...watcher,
        id: watcher.id?.toString() || ''
      }));
      setWatchers(formattedData);
      setError('');
    } catch (err) {
      setError('Не удалось загрузить наблюдателей');
      console.error('Ошибка загрузки наблюдателей:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWatchers();
    const interval = setInterval(loadWatchers, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleWatcherCreated = () => {
    loadWatchers();
    showNotification('success', 'Наблюдатель успешно создан');
  };

  const handleWatcherUpdated = () => {
    loadWatchers();
    showNotification('success', 'Наблюдатель успешно обновлен');
  };

  const handleToggleWatcher = async (watcherId, currentStatus) => {
    try {
      const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
      await updateWatcher(watcherId, { status: newStatus });
      showNotification('success', `Наблюдатель ${newStatus === 'active' ? 'активирован' : 'деактивирован'}`);
      loadWatchers();
    } catch (err) {
      showNotification('error', 'Не удалось изменить статус наблюдателя');
    }
  };

  const handleDeleteWatcher = async () => {
    try {
      await deleteWatcher(actionDialog.watcherId);
      setWatchers(watchers.filter(w => w.id !== actionDialog.watcherId));
      showNotification('success', 'Наблюдатель успешно удален');
      setActionDialog({ open: false, type: '', watcherId: null, watcherName: '' });
    } catch (err) {
      showNotification('error', 'Не удалось удалить наблюдателя');
      console.error('Ошибка удаления наблюдателя:', err);
    }
  };

  const handleEditClick = (watcher) => {
    setEditingWatcher(watcher);
    setShowEditModal(true);
  };

  const handleActionClick = (type, watcher) => {
    setActionDialog({
      open: true,
      type,
      watcherId: watcher.id,
      watcherName: watcher.watch_dir || 'Наблюдатель'
    });
  };

  const toggleRowExpand = (watcherId) => {
    setExpandedRows(prev => ({
      ...prev,
      [watcherId]: !prev[watcherId]
    }));
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'success';
      case 'inactive': return 'error';
      default: return 'default';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'active': return 'Активен';
      case 'inactive': return 'Неактивен';
      default: return 'Неизвестно';
    }
  };

  const formatTime = (time) => {
    if (!time) return '—';
    try {
      return new Date(time).toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return 'Некорректная дата';
    }
  };

  const formatTimeAgo = (time) => {
    if (!time) return '—';
    try {
      const now = new Date();
      const past = new Date(time);
      const diffMs = now - past;
      const diffMins = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      
      if (diffMins < 60) return `${diffMins} мин назад`;
      if (diffHours < 24) return `${diffHours} ч назад`;
      return `${diffDays} дн назад`;
    } catch (e) {
      return '—';
    }
  };

  const getCodecIcon = (codec) => {
    if (codec?.includes('av1')) return '🎬 AV1';
    if (codec?.includes('vp9')) return '📹 VP9';
    if (codec?.includes('x264')) return '🎥 H.264';
    return codec || '—';
  };

  const getPresetInfo = (preset) => {
    if (!preset) return null;
    
    return {
      name: preset.name,
      codec: preset.video_codec,
      quality: preset.crf,
      pix_fmt: preset.pix_fmt,
      category: preset.Category?.name
    };
  };

  const renderPathInfo = (watchDir, outputDir) => {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <FolderOpen fontSize="small" color="primary" />
          <Tooltip title={watchDir}>
            <Typography variant="body2" noWrap sx={{ maxWidth: 150 }}>
              {watchDir?.split('/').pop() || '—'}
            </Typography>
          </Tooltip>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <FolderSpecial fontSize="small" color="secondary" />
          <Tooltip title={outputDir}>
            <Typography variant="body2" noWrap sx={{ maxWidth: 150 }}>
              {outputDir?.split('/').pop() || '—'}
            </Typography>
          </Tooltip>
        </Box>
      </Box>
    );
  };

  const renderPresetDetails = (preset) => {
    if (!preset) return '—';
    
    const info = getPresetInfo(preset);
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        <Typography variant="body2" fontWeight="medium">
          {info.name}
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Chip 
            label={getCodecIcon(info.codec)} 
            size="small" 
            variant="outlined"
            color="primary"
          />
          <Chip 
            label={`CRF: ${info.quality}`} 
            size="small" 
            variant="outlined"
          />
          <Chip 
            label={info.pix_fmt} 
            size="small" 
            variant="outlined"
            color="secondary"
          />
        </Box>
      </Box>
    );
  };

  const renderExpandedContent = (watcher) => {
    const presetInfo = getPresetInfo(watcher.Preset);
    
    return (
      <TableRow>
        <TableCell colSpan={8} sx={{ py: 2, backgroundColor: 'grey.50' }}>
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Typography variant="subtitle2" gutterBottom color="primary">
                  📋 Детали пресета
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="caption" color="text.secondary">Кодек:</Typography>
                    <Typography variant="caption">{presetInfo?.codec || '—'}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="caption" color="text.secondary">Качество (CRF):</Typography>
                    <Typography variant="caption">{presetInfo?.quality || '—'}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="caption" color="text.secondary">Формат пикселей:</Typography>
                    <Typography variant="caption">{presetInfo?.pix_fmt || '—'}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="caption" color="text.secondary">Категория:</Typography>
                    <Typography variant="caption">{presetInfo?.category || '—'}</Typography>
                  </Box>
                </Box>
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Typography variant="subtitle2" gutterBottom color="primary">
                  📂 Полные пути
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Исходная папка:
                    </Typography>
                    <Typography variant="caption" display="block" sx={{ wordBreak: 'break-all' }}>
                      {watcher.watch_dir || '—'}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Выходная папка:
                    </Typography>
                    <Typography variant="caption" display="block" sx={{ wordBreak: 'break-all' }}>
                      {watcher.output_dir || '—'}
                    </Typography>
                  </Box>
                </Box>
              </Paper>
            </Grid>

            <Grid item xs={12}>
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Typography variant="subtitle2" gutterBottom color="primary">
                  ⚙️ Дополнительная информация
                </Typography>
                <Grid container spacing={1}>
                  <Grid item xs={6} sm={3}>
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Расширение файлов:
                      </Typography>
                      <Chip 
                        label={watcher.file_extension || '—'} 
                        size="small" 
                        icon={<ExtensionIcon />}
                        sx={{ mt: 0.5 }}
                      />
                    </Box>
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Создан:
                      </Typography>
                      <Typography variant="caption" display="block">
                        {formatTime(watcher.created_at)}
                      </Typography>
                    </Box>
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Обновлен:
                      </Typography>
                      <Typography variant="caption" display="block">
                        {formatTime(watcher.updated_at)}
                      </Typography>
                    </Box>
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Последняя проверка:
                      </Typography>
                      <Typography variant="caption" display="block">
                        {formatTimeAgo(watcher.last_checked)}
                      </Typography>
                    </Box>
                  </Grid>
                </Grid>
              </Paper>
            </Grid>
          </Grid>
        </TableCell>
      </TableRow>
    );
  };

  const stats = {
    total: watchers.length,
    active: watchers.filter(w => w.status === 'active').length,
    inactive: watchers.filter(w => w.status === 'inactive').length,
    av1Presets: watchers.filter(w => w.Preset?.video_codec?.includes('av1')).length,
    videoPresets: watchers.filter(w => w.Preset?.Category?.name === 'Video').length,
  };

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
                    Наблюдатели за файлами
                  </Typography>
                  <Box sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', md: 'row' },
                    gap: 1
                  }}>
                    <Button
              variant="outlined"
                      startIcon={<RefreshIcon />}
              onClick={loadWatchers}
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


        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={6} sm={3}>
            <Card sx={{ bgcolor: alpha('#2196f3', 0.1) }}>
              <CardContent sx={{ p: 2 }}>
                <Typography variant="h3" fontWeight="bold" color="primary">
                  {stats.total}
                </Typography>
                <Typography color="text.secondary" variant="body2">
                  Всего наблюдателей
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card sx={{ bgcolor: alpha('#4caf50', 0.1) }}>
              <CardContent sx={{ p: 2 }}>
                <Typography variant="h3" fontWeight="bold" color="success">
                  {stats.active}
                </Typography>
                <Typography color="text.secondary" variant="body2">
                  Активные
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card sx={{ bgcolor: alpha('#9c27b0', 0.1) }}>
              <CardContent sx={{ p: 2 }}>
                <Typography variant="h3" fontWeight="bold" color="secondary">
                  {stats.videoPresets}
                </Typography>
                <Typography color="text.secondary" variant="body2">
                  Видео обработка
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Paper>

      <Paper sx={{ width: '100%', overflow: 'hidden', borderRadius: 2 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error" sx={{ m: 2 }}>
            {error}
          </Alert>
        ) : watchers.length === 0 ? (
          <Alert severity="info" sx={{ m: 2 }}>
            Наблюдатели не найдены. Создайте нового наблюдателя.
          </Alert>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: 'grey.100' }}>
                  <TableCell sx={{ fontWeight: 'bold', width: 50 }}></TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>ID</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Статус</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Папки</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Пресет</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Расширение</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Последняя проверка</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>Действия</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {watchers.map((watcher) => (
                  <React.Fragment key={watcher.id}>
                    <TableRow hover>
                      <TableCell>
                        <IconButton
                          size="small"
                          onClick={() => toggleRowExpand(watcher.id)}
                        >
                          {expandedRows[watcher.id] ? <ExpandLess /> : <ExpandMore />}
                        </IconButton>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2" fontFamily="monospace">
                          #{watcher.id}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Switch
                            size="small"
                            checked={watcher.status === 'active'}
                            onChange={() => handleToggleWatcher(watcher.id, watcher.status)}
                            color="success"
                          />
                          <Chip 
                            label={getStatusText(watcher.status)} 
                            size="small" 
                            color={getStatusColor(watcher.status)}
                            sx={{ minWidth: 90 }}
                          />
                        </Box>
                      </TableCell>

                      <TableCell>
                        {renderPathInfo(watcher.watch_dir, watcher.output_dir)}
                      </TableCell>

                      <TableCell>
                        {renderPresetDetails(watcher.Preset)}
                      </TableCell>

                      <TableCell>
                        <Chip 
                          label={`.${watcher.file_extension || '—'}`} 
                          size="small"
                          color="info"
                          variant="outlined"
                          icon={<ExtensionIcon />}
                        />
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2">
                          {formatTime(watcher.last_checked)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {formatTimeAgo(watcher.last_checked)}
                        </Typography>
                      </TableCell>

                      <TableCell align="center">
                        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
                          <Tooltip title="Редактировать">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => handleEditClick(watcher)}
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Удалить">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => handleActionClick('delete', watcher)}
                              disabled={watcher.status === 'active'}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                    
                    {expandedRows[watcher.id] && renderExpandedContent(watcher)}
                  </React.Fragment>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      <Dialog
        open={actionDialog.open && actionDialog.type === 'delete'}
        onClose={() => setActionDialog({ open: false, type: '', watcherId: null, watcherName: '' })}
      >
        <DialogTitle>Подтверждение удаления</DialogTitle>
        <DialogContent>
          <Typography>
            Вы уверены, что хотите удалить наблюдателя из папки 
            <strong> {actionDialog.watcherName}</strong>?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Все связанные данные будут удалены. Это действие нельзя отменить.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setActionDialog({ open: false, type: '', watcherId: null, watcherName: '' })}>
            Отмена
          </Button>
          <Button 
            onClick={handleDeleteWatcher} 
            color="error" 
            variant="contained"
            autoFocus
          >
            Удалить
          </Button>
        </DialogActions>
      </Dialog>

      <CreateWatcherModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={handleWatcherCreated}
      />

      {editingWatcher && (
        <CreateWatcherModal
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            setEditingWatcher(null);
          }}
          onUpdated={handleWatcherUpdated}
          preset={editingWatcher}
          mode="edit"
        />
      )}
    </Box>
  );
};

export default WatchersPage;