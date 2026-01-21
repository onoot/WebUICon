import React, { useState, useEffect } from 'react';
import {
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  IconButton,
  Typography,
  Box,
  Paper,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  CircularProgress,
  Tooltip,
  Divider,
  Chip,
} from '@mui/material';
import {
  ArrowBack,
  Refresh as RefreshIcon,
  Folder as FolderIcon,
  InsertDriveFile as FileIcon,
  Check as CheckIcon,
  Lock as LockIcon,
  Error as ErrorIcon,
  ChevronRight,
  CheckCircle,
} from '@mui/icons-material';

const PathSelectorDialog = ({
  open,
  onClose,
  maxWidth = "md",
  settingKey,
  currentPath,
  onPathSelected,
  type = "folder", 
  title = type === "folder" ? "Выбор папки" : "Выбор файла",
  buttonText = type === "folder" ? "Сохранить путь" : "Выбрать файл",
  fetchFileSystem,
  showNotification,
}) => {
  const [state, setState] = useState({
    fileTree: [],
    currentRoot: '',
    parentPath: null,
    platform: null,
    isRoot: false,
    loading: false,
    selectedPath: currentPath || '',
  });

  const getParentDirectory = (path) => {
    if (!path) return '';
    
    if (path.includes('\\')) {
      const parts = path.split('\\').filter(p => p.trim() !== '');
      if (parts.length > 1) {
        return parts.slice(0, -1).join('\\');
      }
      if (path.endsWith(':\\')) {
        return '';
      }
      return '';
    }
    
    const parts = path.split('/').filter(p => p.trim() !== '');
    if (parts.length > 1) {
      return '/' + parts.slice(0, -1).join('/');
    }
    return '/';
  };

  const canGoUp = () => {
    const { currentRoot } = state;
    if(!currentRoot || currentRoot.length === 0) {
      return false;
    }
    return true;
  };

  const goUpOneLevel = async () => {
    const { parentPath, currentRoot } = state;
    
    if (parentPath !== null && parentPath !== undefined) {
      await loadFileTree(parentPath);
    } 
    else if (currentRoot) {
      const parent = getParentDirectory(currentRoot);
      if (parent !== null && parent !== undefined) {
        await loadFileTree(parent);
      } else {
        await loadFileTree('');
      }
      if(!currentRoot || currentRoot.length === 0){
        await loadFileTree('');
      }
    }
  };

  const loadFileTree = async (root = '') => {
    try {
      setState(prev => ({ ...prev, loading: true }));
      
      const response = await fetchFileSystem(root);
      
      setState(prev => ({
        ...prev,
        fileTree: response.items || [], 
        currentRoot: response.currentPath || root,
        parentPath: response.parentPath || null,
        platform: response.platform,
        isRoot: response.isRoot || false,
        loading: false
      }));
    } catch (err) {
      console.error('Ошибка загрузки файловой структуры:', err);
      showNotification?.('error', 'Не удалось загрузить файловую структуру');
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  useEffect(() => {
    if (open) {
      const initialRoot = getParentDirectory(currentPath) || '';
      setState({
        fileTree: [],
        currentRoot: initialRoot,
        parentPath: null,
        platform: null,
        isRoot: false,
        loading: true,
        selectedPath: currentPath || '',
      });
      loadFileTree(initialRoot);
    }
  }, [open, currentPath]);

  const handleFolderSelect = (path) => {
    setState(prev => ({ ...prev, selectedPath: path }));
  };

  const handleEnterFolder = async (folderPath) => {
    await loadFileTree(folderPath);
  };

  const handleSelectCurrentFolder = () => {
    const { currentRoot, selectedPath } = state;
    if (currentRoot) {
      setState(prev => ({ ...prev, selectedPath: currentRoot }));
      showNotification?.('success', 'Текущая папка выбрана');
    }
  };

  const handleFileSelect = (item) => {
    if (type === "file" && !item.isDirectory) {
      setState(prev => ({ ...prev, selectedPath: item.path }));
    }
  };

  const handleDialogSave = () => {
    if (state.selectedPath) {
      onPathSelected(state.selectedPath);
      onClose();
      showNotification?.('success','Не забудьте сохранить выбор');
    } else {
      showNotification?.('warning', type === "folder" ? 'Выберите папку' : 'Выберите файл');
    }
  };

  const renderBreadcrumbs = () => {
    const { currentRoot, platform } = state;
    
    if (!currentRoot) {
      return (
        <Chip
          label="Корневая папка"
          size="small"
          color="primary"
          variant="outlined"
        />
      );
    }
    
    if (platform === 'win32') {
      if (currentRoot.startsWith('\\\\')) {
        const parts = currentRoot.split('\\').filter(part => part.trim() !== '');
        
        return [
          <Chip
            key="network"
            label="Сеть"
            size="small"
            onClick={() => loadFileTree('\\\\')}
            clickable
            variant="outlined"
            sx={{ cursor: 'pointer' }}
          />,
          ...parts.map((part, index) => {
            const pathToHere = parts.slice(0, index + 1).join('\\');
            const fullPath = '\\\\' + pathToHere;
            return (
              <React.Fragment key={fullPath}>
                <ChevronRight fontSize="small" sx={{ color: 'text.secondary' }} />
                <Chip
                  label={part}
                  size="small"
                  onClick={() => loadFileTree(fullPath)}
                  clickable
                  variant={index === parts.length - 1 ? "filled" : "outlined"}
                  color={index === parts.length - 1 ? "primary" : "default"}
                  sx={{ cursor: 'pointer' }}
                />
              </React.Fragment>
            );
          })
        ];
      } else {
        const driveLetter = currentRoot.substring(0, 2);
        const pathAfterDrive = currentRoot.substring(2);
        const parts = pathAfterDrive.split('\\').filter(part => part.trim() !== '');
        
        return [
          <Chip
            key={driveLetter}
            label={driveLetter}
            size="small"
            onClick={() => loadFileTree(driveLetter + '\\')}
            clickable
            variant="outlined"
            sx={{ cursor: 'pointer' }}
          />,
          ...parts.map((part, index) => {
            const pathToHere = driveLetter + '\\' + parts.slice(0, index + 1).join('\\');
            return (
              <React.Fragment key={pathToHere}>
                <ChevronRight fontSize="small" sx={{ color: 'text.secondary' }} />
                <Chip
                  label={part}
                  size="small"
                  onClick={() => loadFileTree(pathToHere)}
                  clickable
                  variant={index === parts.length - 1 ? "filled" : "outlined"}
                  color={index === parts.length - 1 ? "primary" : "default"}
                  sx={{ cursor: 'pointer' }}
                />
              </React.Fragment>
            );
          })
        ];
      }
    } else {
      const parts = currentRoot.split('/').filter(part => part.trim() !== '');
      
      return [
        <Chip
          key="root"
          label="/"
          size="small"
          onClick={() => loadFileTree('/')}
          clickable
          variant="outlined"
          sx={{ cursor: 'pointer' }}
        />,
        ...parts.map((part, index) => {
          const pathToHere = '/' + parts.slice(0, index + 1).join('/');
          return (
            <React.Fragment key={pathToHere}>
              <ChevronRight fontSize="small" sx={{ color: 'text.secondary' }} />
              <Chip
                label={part}
                size="small"
                onClick={() => loadFileTree(pathToHere)}
                clickable
                variant={index === parts.length - 1 ? "filled" : "outlined"}
                color={index === parts.length - 1 ? "primary" : "default"}
                sx={{ cursor: 'pointer' }}
              />
            </React.Fragment>
          );
        })
      ];
    }
  };

  const renderPathList = () => {
    const { fileTree, loading } = state;
    
    if (loading) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress size={30} />
        </Box>
      );
    }
    
    if (!fileTree || !Array.isArray(fileTree)) {
      return (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <Typography color="text.secondary">Нет данных</Typography>
        </Box>
      );
    }

    // Фильтруем элементы в зависимости от типа выбора
    const filteredItems = type === "folder" 
      ? fileTree.filter(item => item.isDirectory)
      : fileTree;

    if (filteredItems.length === 0) {
      return (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <Typography color="text.secondary">
            {type === "folder" ? "В этой папке нет подпапок" : "В этой папке нет файлов"}
          </Typography>
        </Box>
      );
    }

    return filteredItems.map((item) => {
      const isSelected = state.selectedPath === item.path;
      const isFolder = item.isDirectory;
      const isSelectable = type === "folder" ? isFolder : !isFolder;

      let modifiedText = '';
      if (item.modified) {
        try {
          const modifiedDate = new Date(item.modified);
          modifiedText = modifiedDate.toLocaleString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          });
        } catch (e) {
          modifiedText = 'Неизвестно';
        }
      }

      const permissionText = item.permissions?.writable ? 'Чтение/Запись' : 'Только чтение';

      const handleClick = () => {
        if (type === "folder" && isFolder) {
          handleFolderSelect(item.path);
        } else if (type === "file" && !isFolder) {
          handleFileSelect(item);
        }
      };

      const handleDoubleClick = () => {
        if (isFolder) {
          handleEnterFolder(item.path);
        }
      };

      return (
        <ListItemButton
          key={item.path}
          onClick={handleClick}
          onDoubleClick={handleDoubleClick}
          selected={isSelected}
          sx={{
            bgcolor: isSelected ? 'primary.light' : 'transparent',
            '&.Mui-selected': {
              bgcolor: 'primary.main',
              color: 'white',
              '&:hover': { bgcolor: 'primary.dark' },
            },
            '&:hover': {
              bgcolor: isSelected ? 'primary.dark' : 'action.hover',
            },
            opacity:  1,
          }}
        >
          <ListItemIcon sx={{ minWidth: 36 }}>
            {isFolder ? <FolderIcon /> : <FileIcon />}
          </ListItemIcon>
          <Box sx={{ flex: 1 }}>
            <ListItemText 
              primary={
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography variant="body2" fontWeight="medium">
                    {item.name}
                  </Typography>
                  {item.error && (
                    <Tooltip title={item.error}>
                      <ErrorIcon fontSize="small" color="error" />
                    </Tooltip>
                  )}
                  {!item.permissions?.readable && (
                    <Tooltip title="Нет доступа для чтения">
                      <LockIcon fontSize="small" color="warning" />
                    </Tooltip>
                  )}
                </Box>
              }
              secondary={
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                  <Typography variant="caption" color="text.secondary">
                    {item.path}
                  </Typography>
                  {modifiedText && (
                    <Typography variant="caption" color="text.secondary">
                      Изменен: {modifiedText}
                    </Typography>
                  )}
                  {isFolder && (
                    <Typography variant="caption" color={item.permissions?.writable ? 'success.main' : 'warning.main'}>
                      {permissionText}
                    </Typography>
                  )}
                </Box>
              }
              secondaryTypographyProps={{
                component: 'div'
              }}
            />
          </Box>
          {isFolder && <ChevronRight sx={{ color: 'action.active', ml: 1 }} />}
        </ListItemButton>
      );
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={maxWidth}
      fullWidth
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6">{title}</Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Обновить список">
              <IconButton
                size="small"
                onClick={() => loadFileTree(state.currentRoot || '')}
              >
                <RefreshIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      </DialogTitle>
      <DialogContent>
        <Box sx={{ mb: 2 }}>
          <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}>
              <Button
                size="small"
                startIcon={<ArrowBack />}
                onClick={goUpOneLevel}
                disabled={!canGoUp()}
                variant="outlined"
              >
                На уровень выше
              </Button>
              
              <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />
              
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
                {renderBreadcrumbs()}
              </Box>
            </Box>
          </Paper>
        </Box>

        {/* Список элементов */}
        <Paper variant="outlined" sx={{ maxHeight: 400, overflow: 'auto' }}>
          <List dense disablePadding>
            {renderPathList()}
          </List>
        </Paper>

        {/* Статистика и информация */}
        <Box sx={{ mt: 2 }}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Текущая папка:
                </Typography>
                <Typography variant="body2" sx={{ wordBreak: 'break-all', fontWeight: 'medium' }}>
                  {state.currentRoot || 'Корневая папка'}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Выбранный {type === "folder" ? "путь" : "файл"}:
                </Typography>
                <Typography 
                  variant="body2" 
                  sx={{ 
                    wordBreak: 'break-all',
                    color: state.selectedPath ? 'primary.main' : 'text.secondary',
                    fontWeight: state.selectedPath ? 'medium' : 'normal'
                  }}
                >
                  {state.selectedPath || `Не выбран ${type === "folder" ? "путь" : "файл"}`}
                </Typography>
              </Grid>
              <Grid item xs={12}>
                <Divider sx={{ my: 1 }} />
                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <FolderIcon fontSize="small" color="action" />
                    <Typography variant="caption" color="text.secondary">
                      Папок: {state.fileTree?.filter(item => item.isDirectory).length || 0}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <FileIcon fontSize="small" color="action" />
                    <Typography variant="caption" color="text.secondary">
                      Файлов: {state.fileTree?.filter(item => !item.isDirectory).length || 0}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <CheckCircle fontSize="small" color="success" />
                    <Typography variant="caption" color="text.secondary">
                      Доступно: {state.fileTree?.filter(item => item.permissions?.readable).length || 0}
                    </Typography>
                  </Box>
                </Box>
              </Grid>
            </Grid>
          </Paper>
        </Box>
      </DialogContent>
      <DialogActions sx={{ p: 2, gap: 1 }}>
        <Button 
          onClick={onClose}
          variant="outlined"
        >
          Отмена
        </Button>
        {type === "folder" && (
          <Button 
            variant="outlined"
            onClick={handleSelectCurrentFolder}
            disabled={!state.currentRoot}
            startIcon={<FolderIcon />}
          >
            Выбрать текущую папку
          </Button>
        )}
        <Button 
          onClick={handleDialogSave}
          variant="contained"
          disabled={!state.selectedPath}
          startIcon={<CheckIcon />}
        >
          {buttonText}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default PathSelectorDialog;