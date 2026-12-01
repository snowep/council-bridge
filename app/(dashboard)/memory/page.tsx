'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  CircularProgress,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Alert,
  Card,
  CardContent,
  TextField,
  InputAdornment,
  Button,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
} from '@mui/material';
import {
  SearchOutlined,
  RefreshOutlined,
  VisibilityOutlined,
  DeleteOutlined,
} from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/auth-context';
import type { MemoryEntry, MemoryCategory, MemoryType } from '@/types/api';

const MemoryPage: React.FC = () => {
  const router = useRouter();
  const { authContext, isLoading: authLoading } = useAuth();
  const [memories, setMemories] = useState<MemoryEntry[]>([]);
  const [selectedMemory, setSelectedMemory] = useState<MemoryEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchValue, setSearchValue] = useState('');
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [memoryToDelete, setMemoryToDelete] = useState<MemoryEntry | null>(null);

  useEffect(() => {
    if (!authLoading && !authContext) {
      router.push('/login');
    }
  }, [authLoading, authContext, router]);

  const fetchMemories = useCallback(async () => {
    if (!authContext) return;
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('session_token');
      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
      const params = new URLSearchParams();
      if (searchValue) params.set('search', searchValue);
      const response = await fetch(`/api/memory?${params.toString()}`, { headers }).then(r => r.json());
      setMemories(Array.isArray(response?.memories) ? response.memories : []);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch memories';
      setError(message);
      console.error('Memory fetch error:', err);
      setMemories([]);
    } finally {
      setLoading(false);
    }
  }, [authContext, searchValue]);

  useEffect(() => {
    if (authContext) {
      fetchMemories();
    }
  }, [authContext, fetchMemories]);

  const fetchMemoryDetails = async (memoryId: string) => {
    if (!authContext) return;
    try {
      const token = localStorage.getItem('session_token');
      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
      const response = await fetch(`/api/memory/${memoryId}`, { headers }).then(r => r.json());
      setSelectedMemory(response.memory);
      setViewDialogOpen(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch memory details';
      setError(message);
      console.error('Memory details fetch error:', err);
    }
  };

  const handleDelete = async (memory: MemoryEntry) => {
    setMemoryToDelete(memory);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!memoryToDelete || !authContext) return;
    try {
      const token = localStorage.getItem('session_token');
      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
      await fetch(`/api/memory/${memoryToDelete.memory_id}`, {
        method: 'POST',
        headers,
      }).then(r => r.json());
      setDeleteDialogOpen(false);
      setMemoryToDelete(null);
      fetchMemories();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to archive memory';
      setError(message);
      console.error('Memory archive error:', err);
    }
  };

  const handleRefresh = () => {
    fetchMemories();
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getCategoryColor = (category: MemoryCategory) => {
    const colors: Record<string, 'primary' | 'secondary' | 'success' | 'warning' | 'info' | 'error' | 'default'> = {
      'individual_persona': 'primary',
      'council_shared': 'secondary',
      'meeting_history': 'success',
      'decision_resolution': 'warning',
      'idea_proposal': 'info',
      'research_evidence': 'primary',
      'lesson_learned': 'secondary',
      'unresolved_question': 'warning',
      'division_shared': 'success',
      'division_private': 'default',
      'staff_private': 'default',
      'business_context': 'info',
      'task_history': 'primary',
      'cross_division': 'secondary',
    };
    return colors[category] || 'default';
  };

  const getTypeColor = (type: MemoryType) => {
    const colors: Record<string, 'primary' | 'secondary' | 'success' | 'warning' | 'info' | 'error' | 'default'> = {
      'memory_entry': 'default',
      'task_created': 'primary',
      'task_updated': 'info',
      'task_completed': 'success',
      'deliverable_submitted': 'primary',
      'deliverable_approved': 'success',
      'deliverable_rejected': 'error',
      'execution_requested': 'info',
      'execution_approved': 'success',
      'execution_completed': 'success',
      'meeting_phase': 'secondary',
      'council_decision': 'warning',
      'staff_appointed': 'info',
    };
    return colors[type] || 'default';
  };

  if (authLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!authContext) {
    return null;
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Alert severity="error" onClose={() => setError(null)} aria-live="polite">
          {error}
          <Button onClick={handleRefresh} startIcon={<RefreshOutlined />} size="small" sx={{ ml: 2 }}>
            Retry
          </Button>
        </Alert>
      </Box>
    );
  }

  const filteredMemories = memories.filter(m =>
    m.content.toLowerCase().includes(searchValue.toLowerCase()) ||
    m.title.toLowerCase().includes(searchValue.toLowerCase()) ||
    m.category.toLowerCase().includes(searchValue.toLowerCase()) ||
    m.memory_type.toLowerCase().includes(searchValue.toLowerCase()) ||
    m.tags.some(tag => tag.toLowerCase().includes(searchValue.toLowerCase()))
  );

  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>Memory</Typography>
        <Tooltip title="Refresh memories">
          <IconButton onClick={handleRefresh} disabled={loading} aria-label="Refresh">
            <RefreshOutlined />
          </IconButton>
        </Tooltip>
      </Box>

      <Box sx={{ mb: 2 }}>
        <TextField
          placeholder="Search memories..."
          size="small"
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
          variant="outlined"
          sx={{ maxWidth: 400 }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchOutlined color="action" sx={{ mr: 1 }} />
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>

      {filteredMemories.length === 0 ? (
        <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
          {searchValue ? 'No matching memories found' : 'No memories found'}
        </Typography>
      ) : (
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Memory ID</TableCell>
                <TableCell>Title</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Tags</TableCell>
                <TableCell>Created</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredMemories.map((memory) => (
                <TableRow key={memory.memory_id} hover>
                  <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.875rem', maxWidth: 150 }}>
                    {memory.memory_id}
                  </TableCell>
                  <TableCell sx={{ maxWidth: 300 }}>
                    {memory.title}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={memory.category}
                      size="small"
                      color={getCategoryColor(memory.category)}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={memory.memory_type}
                      size="small"
                      color={getTypeColor(memory.memory_type)}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell sx={{ maxWidth: 200 }}>
                    {memory.tags.length > 0 ? (
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {memory.tags.slice(0, 3).map((tag) => (
                          <Chip key={tag} label={tag} size="small" variant="outlined" />
                        ))}
                        {memory.tags.length > 3 && (
                          <Chip
                            label={`+${memory.tags.length - 3} more`}
                            size="small"
                            variant="outlined"
                            color="default"
                          />
                        )}
                      </Box>
                    ) : (
                      <Typography variant="body2" color="text.secondary">—</Typography>
                    )}
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
                    {formatDate(memory.created_at)}
                  </TableCell>
                  <TableCell>
                    <Tooltip title="View Details">
                      <IconButton onClick={() => fetchMemoryDetails(memory.memory_id)} aria-label="View details" size="small">
                        <VisibilityOutlined />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton onClick={() => handleDelete(memory)} aria-label="Delete" size="small" color="error">
                        <DeleteOutlined />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* View Memory Details Dialog */}
      <Dialog
        open={viewDialogOpen}
        onClose={() => setViewDialogOpen(false)}
        maxWidth="lg"
        fullWidth
        sx={{ '& .MuiDialog-paper': { maxHeight: '80vh', overflow: 'auto' } }}
      >
        {selectedMemory && (
          <>
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="h6">Memory Details</Typography>
                <Typography variant="body2" color="text.secondary">
                  {selectedMemory.memory_id}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Chip
                  label={selectedMemory.category}
                  size="small"
                  color={getCategoryColor(selectedMemory.category)}
                  variant="outlined"
                />
                <Chip
                  label={selectedMemory.memory_type}
                  size="small"
                  color={getTypeColor(selectedMemory.memory_type)}
                  variant="outlined"
                />
              </Box>
            </DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {/* Memory Info */}
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Memory Information</Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Memory ID</Typography>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                          {selectedMemory.memory_id}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Category</Typography>
                        <Typography variant="body1">{selectedMemory.category}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Type</Typography>
                        <Typography variant="body1">{selectedMemory.memory_type}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Owner</Typography>
                        <Typography variant="body1">{selectedMemory.owner_type}: {selectedMemory.owner_id}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Confidence</Typography>
                        <Typography variant="body1">{selectedMemory.confidence}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Created</Typography>
                        <Typography variant="body1">{formatDateTime(selectedMemory.created_at)}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Updated</Typography>
                        <Typography variant="body1">{formatDateTime(selectedMemory.updated_at)}</Typography>
                      </Box>
                      {selectedMemory.tags.length > 0 && (
                        <Box>
                          <Typography variant="caption" color="text.secondary">Tags</Typography>
                          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                            {selectedMemory.tags.map((tag) => (
                              <Chip key={tag} label={tag} size="small" variant="outlined" />
                            ))}
                          </Box>
                        </Box>
                      )}
                    </Box>
                  </CardContent>
                </Card>

                {/* Content */}
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Title</Typography>
                    <Typography variant="body1">{selectedMemory.title}</Typography>
                    <Divider sx={{ my: 2 }} />
                    <Typography variant="h6" gutterBottom>Content</Typography>
                    <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                      {selectedMemory.content}
                    </Typography>
                  </CardContent>
                </Card>
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => { setDeleteDialogOpen(false); setMemoryToDelete(null); }}
        maxWidth="sm"
        fullWidth
      >
        {memoryToDelete && (
          <>
            <DialogTitle>Delete Memory</DialogTitle>
            <DialogContent>
              <Typography variant="body1">
                Are you sure you want to delete this memory?
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontFamily: 'monospace', fontSize: '0.875rem' }}>
                {memoryToDelete.memory_id}
              </Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>
                {memoryToDelete.title}
              </Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>
                {memoryToDelete.content.substring(0, 200)}{memoryToDelete.content.length > 200 ? '...' : ''}
              </Typography>
              <Alert severity="warning" sx={{ mt: 2 }}>
                This action cannot be undone.
              </Alert>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => { setDeleteDialogOpen(false); setMemoryToDelete(null); }}>Cancel</Button>
              <Button variant="contained" color="error" onClick={confirmDelete}>Delete</Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
};

export default MemoryPage;