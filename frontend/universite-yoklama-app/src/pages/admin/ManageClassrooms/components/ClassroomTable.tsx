'use client';


import { motion } from 'framer-motion';
import {
  Building2,
  MapPin,
  Eye,
  Edit2,
  Trash2,
  CheckCircle,
  XCircle,
  Navigation,
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import type { Classroom } from '../types';

interface ClassroomTableProps {
  classrooms: Classroom[];
  isLoading: boolean;
  onEdit: (classroom: Classroom) => void;
  onDelete: (classroom: Classroom) => void;
  onViewDetails: (classroom: Classroom) => void;
}

export default function ClassroomTable({
  classrooms,
  isLoading,
  onEdit,
  onDelete,
  onViewDetails,
}: ClassroomTableProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (classrooms.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-16 h-16 rounded-2xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 flex items-center justify-center mb-4">
          <Building2 className="w-8 h-8 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
        </div>
        <h3 className="text-lg font-medium text-mtu-navy-800 dark:text-white mb-2">Derslik Bulunamadı</h3>
        <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
          Arama kriterlerinize uygun derslik bulunamadı.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/10 bg-mtu-turquoise-50/30 dark:bg-mtu-turquoise-900/10">
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
              Derslik
            </th>
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
              Bina
            </th>
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
              Konum
            </th>
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
              Tolerans
            </th>
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
              Durum
            </th>
            <th className="text-right py-4 px-6 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
              İşlemler
            </th>
          </tr>
        </thead>
        <tbody>
          {classrooms.map((classroom, index) => (
            <motion.tr
              key={classroom.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.02 }}
              className="border-b border-mtu-navy-100/20 dark:border-white/5 hover:bg-mtu-turquoise-50/40 dark:hover:bg-mtu-turquoise-500/5 transition-all duration-300 cursor-pointer border-l-2 border-l-transparent hover:border-l-mtu-turquoise-400/50"
              onClick={() => onViewDetails(classroom)}
            >
              {/* Classroom Name */}
              <td className="py-4 px-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-mtu-turquoise-400 to-mtu-turquoise-600 flex items-center justify-center text-white shadow-sm">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <p className="text-mtu-navy-800 dark:text-white font-medium">{classroom.name}</p>
                </div>
              </td>

              {/* Building */}
              <td className="py-4 px-6">
                <span className="text-mtu-gray-600 dark:text-mtu-gray-300">{classroom.buildingName}</span>
              </td>

              {/* Location */}
              <td className="py-4 px-6">
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="w-4 h-4 text-mtu-turquoise-500" />
                  <span className="text-mtu-gray-500 dark:text-mtu-gray-400">
                    {classroom.latitude.toFixed(4)}, {classroom.longitude.toFixed(4)}
                  </span>
                </div>
              </td>

              {/* Tolerance */}
              <td className="py-4 px-6">
                <Badge variant="warning" size="sm">
                  <Navigation className="w-3 h-3 mr-1" />
                  {classroom.tolerance}m
                </Badge>
              </td>

              {/* Status */}
              <td className="py-4 px-6">
                <Badge
                  variant={classroom.isActive ? 'success' : 'error'}
                  size="sm"
                >
                  {classroom.isActive ? (
                    <>
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Aktif
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3 h-3 mr-1" />
                      Pasif
                    </>
                  )}
                </Badge>
              </td>

              {/* Actions */}
              <td className="py-4 px-6 text-right">
                <div className="flex items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={(e) => {
   e.stopPropagation(); onViewDetails(classroom); }}
                    title="Detay"
                  >
                    <Eye className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={(e) => {
   e.stopPropagation(); onEdit(classroom); }}
                    title="Düzenle"
                  >
                    <Edit2 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={(e) => {
   e.stopPropagation(); onDelete(classroom); }}
                    className="text-red-500 hover:text-red-400 hover:bg-red-500/10"
                    title="Sil"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
