# Create API Hook with TanStack Query

Generate a complete API integration hook.

## Template
```tsx
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/apiClient';

interface Entity {
  id: string;
  // Add fields
}

const QUERY_KEY = ['entities'] as const;

export function useEntities() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => apiClient.get<Entity[]>('/entities').then(res => res.data),
  });
}

export function useEntity(id: string) {
  return useQuery({
    queryKey: [...QUERY_KEY, id],
    queryFn: () => apiClient.get<Entity>(`/entities/${id}`).then(res => res.data),
    enabled: !!id,
  });
}

export function useCreateEntity() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: Omit<Entity, 'id'>) => 
      apiClient.post<Entity>('/entities', data).then(res => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });
}

export function useUpdateEntity() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Entity> }) =>
      apiClient.patch<Entity>(`/entities/${id}`, data).then(res => res.data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: [...QUERY_KEY, id] });
    },
  });
}
```