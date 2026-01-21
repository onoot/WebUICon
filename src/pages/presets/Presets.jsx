import React, { useState, useEffect } from 'react';
import { useNotification, useStorage } from '../../contex/index';
import { 
  fetchPresets, 
  deletePreset,
  updatePreset,
  exportPresets,
  importPresets
} from '../../http/dashboard';
import CreatePresetModal from '../../ui/Modals/main/CreatePresetModal';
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
  TextField,
  InputAdornment,
  Checkbox,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
} from '@mui/icons-material';

const PresetsPage = () => {
  const [presets, setPresets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPreset, setEditingPreset] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, presetId: null, presetName: '' });
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [selectedRows, setSelectedRows] = useState(new Set());
  const [selectAll, setSelectAll] = useState(false);
  const [importDialog, setImportDialog] = useState({ open: false, file: null });
  
  const { showNotification } = useNotification();
  const { user } = useStorage();

  const loadPresets = async () => {
    setLoading(true);
    try {
      const data = await fetchPresets();
      setPresets(data || []);
      setError('');
      setSelectedRows(new Set());
      setSelectAll(false);
    } catch (err) {
      setError('Не удалось загрузить пресеты');
      console.error('Ошибка загрузки пресетов:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPresets();
  }, []);

  const handlePresetCreated = () => {
    loadPresets();
    showNotification('success', 'Пресет успешно создан');
  };

  const handlePresetUpdated = () => {
    loadPresets();
    showNotification('success', 'Пресет успешно обновлен');
  };

  const handleDeletePreset = async () => {
    try {
      await deletePreset(deleteDialog.presetId);
      setPresets(presets.filter(p => p.id !== deleteDialog.presetId));
      showNotification('success', 'Пресет успешно удален');
      setDeleteDialog({ open: false, presetId: null, presetName: '' });
    } catch (err) {
      showNotification('error', 'Не удалось удалить пресет');
      console.error('Ошибка удаления пресета:', err);
    }
  };

  const handleEditClick = (preset) => {
    setEditingPreset(preset);
    setShowEditModal(true);
  };

  const handleDeleteClick = (preset) => {
    setDeleteDialog({
      open: true,
      presetId: preset.id,
      presetName: preset.name
    });
  };

  const handleRowSelect = (presetId) => {
    const newSelected = new Set(selectedRows);
    if (newSelected.has(presetId)) {
      newSelected.delete(presetId);
    } else {
      newSelected.add(presetId);
    }
    setSelectedRows(newSelected);
    setSelectAll(false);
  };

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedRows(new Set());
      setSelectAll(false);
    } else {
      const allIds = filteredPresets.map(preset => preset.id);
      setSelectedRows(new Set(allIds));
      setSelectAll(true);
    }
  };
const handleExport = async () => {
  try {
    setLoading(true);
    const params = selectedRows.size > 0 
      ? { ids: Array.from(selectedRows) }
      : { all: true };
    
    const result = await exportPresets(params);
    
    showNotification('success', `Экспорт завершен успешно. Файл ${result.filename} скачан`);
    
    if (selectedRows.size > 0) {
      setSelectedRows(new Set());
      setSelectAll(false);
    }
  } catch (err) {
    showNotification('error', 'Не удалось выполнить экспорт');
    console.error('Ошибка экспорта:', err);
  } finally {
    setLoading(false);
  }
};

const handleImport = async () => {
  if (!importDialog.file) {
    showNotification('warning', 'Выберите файл для импорта');
    return;
  }

  try {
    setLoading(true);
    const formData = new FormData();
    formData.append('file', importDialog.file);

    const result = await importPresets(formData);
    
    if (result.success) {
      if (result.partialSuccess) {
        // Частичный успех - есть предупреждения
        showNotification('warning', result.message);
        
        // Показываем детали в диалоге
        if (result.warnings) {
          const warnings = [];
          
          if (result.warnings.duplicateNames) {
            warnings.push(`Дублирующиеся имена: ${result.warnings.duplicateNames.join(', ')}`);
          }
          
          if (result.warnings.sampleErrors) {
            warnings.push(...result.warnings.sampleErrors);
          }
          
          if (result.warnings.totalErrors > 5) {
            warnings.push(`... и еще ${result.warnings.totalErrors - 5} ошибок`);
          }
          
          setImportDialog(prev => ({ 
            ...prev, 
            errors: warnings,
            isPartialSuccess: true 
          }));
          return; // Не закрываем диалог сразу, показываем предупреждения
        }
      } else {
        // Полный успех
        showNotification('success', result.message);
      }
      
      setImportDialog({ open: false, file: null, errors: null });
      loadPresets();
    } else {
      // Ошибка
      showNotification('error', result.error || 'Ошибка при импорте');
      setImportDialog({ open: false, file: null, errors: null });
    }
  } catch (err) {
    const errorData = err.response?.data;
    if (errorData?.details) {
      // Показываем ошибки валидации в диалоге
      const errors = Array.isArray(errorData.details) 
        ? errorData.details.map(err => typeof err === 'string' ? err : `${err.field}: ${err.message}`)
        : [errorData.details];
      
      setImportDialog(prev => ({ 
        ...prev, 
        errors 
      }));
    } else {
      showNotification('error', errorData?.error || 'Не удалось выполнить импорт');
      setImportDialog({ open: false, file: null, errors: null });
    }
    console.error('Ошибка импорта:', err);
  } finally {
    setLoading(false);
  }
};

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file && (file.type === 'text/csv' || 
                 file.name.endsWith('.csv') || 
                 file.name.endsWith('.xlsx') || 
                 file.name.endsWith('.xls'))) {
      setImportDialog({ open: true, file });
    } else {
      showNotification('error', 'Пожалуйста, выберите файл CSV или Excel');
    }
  };

  const safeToLowerCase = (str) => {
    return (str || '').toString().toLowerCase();
  };

  const filteredPresets = presets.filter(preset => {
    const searchTermLower = searchTerm.toLowerCase();
    
    const matchesSearch = 
      safeToLowerCase(preset.name).includes(searchTermLower) ||
      safeToLowerCase(preset.category).includes(searchTermLower) ||
      (preset.description && safeToLowerCase(preset.description).includes(searchTermLower));
    
    const matchesCategory = 
      filterCategory === 'all' || 
      filterCategory === '' || 
      preset.category === filterCategory;
    
    return matchesSearch && matchesCategory;
  });

  const categories = [...new Set(presets.map(p => p.category).filter(Boolean))];

  const formatFileSize = (size) => {
    if (!size) return '—';
    const num = parseInt(size);
    if (num < 1024) return `${num} B`;
    if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
    if (num < 1024 * 1024 * 1024) return `${(num / (1024 * 1024)).toFixed(1)} MB`;
    return `${(num / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'success';
      case 'inactive': return 'default';
      case 'draft': return 'warning';
      default: return 'default';
    }
  };

  const safeValue = (value, defaultValue = '—') => {
    return value || defaultValue;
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
              onClick={loadPresets}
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

        <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
          <TextField
            placeholder="Поиск по названию, категории или описанию..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            size="small"
            sx={{ flexGrow: 1, minWidth: 300 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
          />
          <TextField
            select
            label="Категория"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            size="small"
            sx={{ minWidth: 200 }}
            SelectProps={{
              native: true,
            }}
          >
            <option value="all">Все категории</option>
            {categories.map(category => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </TextField>
          <Button
            variant="outlined"
            startIcon={<FilterIcon />}
            onClick={() => {
              setSearchTerm('');
              setFilterCategory('all');
            }}
          >
            Сбросить фильтры
          </Button>
        </Box>

        <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
          <Button
            onClick={handleExport}
            variant="outlined"
            sx={{
              minWidth: 200,
              borderColor: '#BFBFBF',
              color: 'black',
              '&:hover': {
                borderColor: '#BFBFBF',
              },
            }}
          >
            {selectedRows.size > 0 ? `Экспорт выделенных (${selectedRows.size})` : 'Экспорт всех'}
          </Button>
          
          <input
            accept=".csv,.xlsx,.xls"
            style={{ display: 'none' }}
            id="import-file"
            type="file"
            onChange={handleFileChange}
          />
          <Button
              component="span"
              variant='outlined'
              sx={{ minWidth: 212 }}
              onClick={() => document.getElementById('import-file').click()}
            >
              Импорт из файла
            </Button>
        </Box>

        <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
          <Chip 
            label={`Всего: ${presets.length}`} 
            color="primary" 
            variant="outlined" 
          />
          <Chip 
            label={`Активные: ${presets.filter(p => p.status === 'active').length}`} 
            color="success" 
            variant="outlined" 
          />
          <Chip 
            label={`Категорий: ${categories.length}`} 
            color="info" 
            variant="outlined" 
          />
          {selectedRows.size > 0 && (
            <Chip 
              label={`Выбрано: ${selectedRows.size}`} 
              color="secondary" 
              variant="outlined" 
            />
          )}
        </Box>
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
        ) : filteredPresets.length === 0 ? (
          <Alert severity="info" sx={{ m: 2 }}>
            {searchTerm || filterCategory !== 'all' ? 'Пресеты не найдены по заданным фильтрам' : 'Пресеты отсутствуют'}
          </Alert>
        ) : (
          <TableContainer sx={{ maxHeight: 600 }}>
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold', width: 50 }}>
                    <Checkbox
                      checked={selectAll}
                      indeterminate={selectedRows.size > 0 && !selectAll}
                      onChange={handleSelectAll}
                      size="small"
                    />
                  </TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>ID</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Название</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Категория</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Видео кодек</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Preset</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>CRF</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>GOP</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Включает видео</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Включает аудио</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Дополнительно</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>Действия</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredPresets.map((preset) => {
                  const generateCommand = (presetData) => {
                    let command = 'ffmpeg: ';
                    
                    if (presetData.include_video) {
                      command += `-c:v ${presetData.video_codec || 'libsvtav1'} `;
                      command += `-preset ${presetData.preset || '6'} `;
                      command += `-crf ${presetData.crf || '28'} `;
                      command += `-g ${presetData.gop || '48'} `;
                      command += `-pix_fmt ${presetData.pix_fmt || 'yuv420p'} `;
                      
                      if (presetData.video_codec === 'libsvtav1') {
                        command += `${presetData.svtav1_tune || '-svtav1-params tune=0'} `;
                        if (presetData.film_grain > 0) {
                          command += `-svtav1-params film-grain=${presetData.film_grain} `;
                        }
                      }
                      
                      if (presetData.additional_params) {
                        try {
                          const extra = JSON.parse(presetData.additional_params);
                          Object.entries(extra).forEach(([key, value]) => {
                            if (key === 'extra_params') {
                              command += `${value} `;
                            } else if (key === 'video_disabled') {
                            } else {
                              command += `-${key} ${value} `;
                            }
                          });
                        } catch (e) {
                          console.error('Ошибка парсинга additional_params:', e);
                        }
                      }
                    }

                    if (presetData.include_audio) {
                      command += `-c:a ${presetData.audio_codec || 'copy'} `;
                    }
                    
                    if (presetData.include_subtitles) {
                      command += `-c:s ${presetData.subtitle_codec || 'copy'} `;
                    }
                    
                    return command.trim();
                  };
                  
                  const ffmpegCommand = generateCommand(preset);
                  
                  const renderAdditionalParams = (params) => {
                    if (!params) return '—';
                    try {
                      const parsed = JSON.parse(params);
                      return Object.entries(parsed).map(([key, value]) => (
                        <Box key={key} sx={{ fontSize: '0.8rem', mb: 0.5 }}>
                          <strong>{key}:</strong> {JSON.stringify(value)}
                        </Box>
                      ));
                    } catch {
                      return <Typography variant="caption">{params}</Typography>;
                    }
                  };

                  return (
                    <TableRow 
                      key={preset.id}
                      hover
                      sx={{ '&:hover': { backgroundColor: 'action.hover' } }}
                    >
                      <TableCell>
                        <Checkbox
                          checked={selectedRows.has(preset.id)}
                          onChange={() => handleRowSelect(preset.id)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>{preset.id}</TableCell>
                      <TableCell>
                        <Box>
                          <Typography fontWeight="medium">
                            {preset.name}
                          </Typography>
                          <Tooltip title={ffmpegCommand} arrow>
                            <Typography variant="caption" color="text.secondary" sx={{ 
                              fontFamily: 'monospace',
                              fontSize: '0.7rem',
                              display: 'block',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              maxWidth: 200,
                              cursor: 'help'
                            }}>
                              {ffmpegCommand}
                            </Typography>
                          </Tooltip>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={preset.Category.name} 
                          size="small" 
                          variant="outlined"
                          color="primary"
                          title={preset.Category.description}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={preset.video_codec} 
                          size="small" 
                          color={preset.video_codec === 'libsvtav1' ? 'error' : 
                                 preset.video_codec === 'libx264' ? 'warning' : 
                                 preset.video_codec === 'libvpx-vp9' ? 'success' : 'default'}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={`${preset.preset}`} 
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
                      <TableCell>
                        <Typography variant="body2">
                          GOP: {preset.gop}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={preset.include_video ? 'Да' : 'Нет'} 
                          size="small" 
                          color={preset.include_video ? 'success' : 'error'}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={preset.include_audio ? 'Да' : 'Нет'} 
                          size="small" 
                          color={preset.include_audio ? 'success' : 'error'}
                        />
                      </TableCell>
                      <TableCell sx={{ maxWidth: 200 }}>
                        <Box sx={{ maxHeight: 100, overflow: 'auto' }}>
                          {renderAdditionalParams(preset.additional_params)}
                        </Box>
                      </TableCell>
                      <TableCell align="center">
                        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
                          <Tooltip title="Редактировать">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => handleEditClick(preset)}
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Удалить">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => handleDeleteClick(preset)}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Копировать команду">
                            <IconButton
                              size="small"
                              color="default"
                              onClick={() => {
                                navigator.clipboard.writeText(ffmpegCommand);
                                showNotification('success', 'Команда скопирована в буфер обмена');
                              }}
                            >
                              <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                                ffmpeg
                              </Typography>
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      <Dialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, presetId: null, presetName: '' })}
      >
        <DialogTitle>Подтверждение удаления</DialogTitle>
        <DialogContent>
          <Typography>
            Вы уверены, что хотите удалить пресет <strong>{deleteDialog.presetName}</strong>?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Это действие нельзя отменить.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog({ open: false, presetId: null, presetName: '' })}>
            Отмена
          </Button>
          <Button 
            onClick={handleDeletePreset} 
            color="error" 
            variant="contained"
            autoFocus
          >
            Удалить
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
  open={importDialog.open}
  onClose={() => setImportDialog({ open: false, file: null, errors: null })}
  maxWidth="md"
>
  <DialogTitle>
    {importDialog.isPartialSuccess ? 'Импорт с предупреждениями' : 'Импорт пресетов'}
  </DialogTitle>
  <DialogContent>
    <Typography gutterBottom>
      Выбран файл: <strong>{importDialog.file?.name}</strong>
    </Typography>
    
    {importDialog.errors ? (
      <Alert 
        severity={importDialog.isPartialSuccess ? "warning" : "error"} 
        sx={{ mt: 2, mb: 2 }}
      >
        <Typography variant="subtitle2" gutterBottom>
          {importDialog.isPartialSuccess ? 'Обнаружены предупреждения:' : 'Обнаружены ошибки:'}
        </Typography>
        <Box sx={{ maxHeight: 200, overflow: 'auto' }}>
          {importDialog.errors.map((error, index) => (
            <Typography key={index} variant="caption" component="div">
              • {error}
            </Typography>
          ))}
        </Box>
      </Alert>
    ) : (
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Продолжить импорт? Существующие пресеты с совпадающими названиями будут обновлены.
      </Typography>
    )}
  </DialogContent>
  <DialogActions>
    <Button onClick={() => setImportDialog({ open: false, file: null, errors: null })}>
      {importDialog.isPartialSuccess ? 'Закрыть' : 'Отмена'}
    </Button>
    {!importDialog.isPartialSuccess && (
      <Button 
        onClick={handleImport} 
        color="primary" 
        variant="contained"
        disabled={loading}
      >
        {loading ? <CircularProgress size={24} /> : 'Импортировать'}
      </Button>
    )}
  </DialogActions>
</Dialog>

      <CreatePresetModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={handlePresetCreated}
      />

      {editingPreset && (
        <CreatePresetModal
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            setEditingPreset(null);
          }}
          onUpdated={handlePresetUpdated}
          preset={editingPreset}
        />
      )}
    </Box>
  );
};

export default PresetsPage;