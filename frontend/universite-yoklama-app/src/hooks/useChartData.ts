
import { useMemo } from 'react';


export interface UseChartDataOptions {

  enabled?: boolean;

  minItems?: number;
}


export interface UseChartDataResult<R> {

  chartData: R[];

  isEmpty: boolean;

  isLoading: boolean;

  count: number;
}


export function useChartData<T, R>(
  data: T[] | undefined | null,
  transformer: (data: T[]) => R[],
  options: UseChartDataOptions = {}
): UseChartDataResult<R> {
  const { enabled = true, minItems = 0 } = options;

  const result = useMemo(() => {
    if (!enabled) {
      return {
        chartData: [] as R[],
        isEmpty: true,
        isLoading: true,
        count: 0,
      };
    }

    if (!data || !Array.isArray(data)) {
      return {
        chartData: [] as R[],
        isEmpty: true,
        isLoading: false,
        count: 0,
      };
    }

    const transformed = transformer(data);

    const isEmpty = transformed.length < minItems;

    return {
      chartData: transformed,
      isEmpty,
      isLoading: false,
      count: transformed.length,
    };
  }, [data, transformer, enabled, minItems]);

  return result;
}


export function useFilteredChartData<T, R>(
  data: T[] | undefined | null,
  filter: (item: T) => boolean,
  transformer: (data: T[]) => R[],
  options: UseChartDataOptions = {}
): UseChartDataResult<R> {
  const filteredData = useMemo(() => {
    if (!data || !Array.isArray(data)) return [];
    return data.filter(filter);
  }, [data, filter]);

  return useChartData(filteredData, transformer, options);
}


export interface UseGroupedChartDataResult<R> {

  groupedData: Record<string, R[]>;

  groups: string[];

  isEmpty: boolean;

  isLoading: boolean;
}

export function useGroupedChartData<T, R>(
  data: T[] | undefined | null,
  groupBy: (item: T) => string,
  transformer: (data: T[]) => R[],
  options: UseChartDataOptions = {}
): UseGroupedChartDataResult<R> {
  const { enabled = true } = options;

  const result = useMemo(() => {
    if (!enabled || !data || !Array.isArray(data)) {
      return {
        groupedData: {} as Record<string, R[]>,
        groups: [],
        isEmpty: true,
        isLoading: !enabled,
      };
    }

    const grouped = data.reduce(
      (acc, item) => {
        const key = groupBy(item);
        if (!acc[key]) {
          acc[key] = [];
        }
        acc[key].push(item);
        return acc;
      },
      {} as Record<string, T[]>
    );

    const transformedGroups: Record<string, R[]> = {};
    for (const [key, items] of Object.entries(grouped)) {
      transformedGroups[key] = transformer(items);
    }

    const groups = Object.keys(transformedGroups);

    return {
      groupedData: transformedGroups,
      groups,
      isEmpty: groups.length === 0,
      isLoading: false,
    };
  }, [data, groupBy, transformer, enabled]);

  return result;
}


export interface AggregatedDataPoint {
  key: string;
  value: number;
  count: number;
  average: number;
}

export function useAggregatedChartData<T>(
  data: T[] | undefined | null,
  keyFn: (item: T) => string,
  valueFn: (item: T) => number,
  options: UseChartDataOptions = {}
): UseChartDataResult<AggregatedDataPoint> {
  const { enabled = true } = options;

  const result = useMemo(() => {
    if (!enabled || !data || !Array.isArray(data)) {
      return {
        chartData: [] as AggregatedDataPoint[],
        isEmpty: true,
        isLoading: !enabled,
        count: 0,
      };
    }

    const aggregated = data.reduce(
      (acc, item) => {
        const key = keyFn(item);
        const value = valueFn(item);

        if (!acc[key]) {
          acc[key] = { sum: 0, count: 0 };
        }
        acc[key].sum += value;
        acc[key].count += 1;

        return acc;
      },
      {} as Record<string, { sum: number; count: number }>
    );

    const chartData: AggregatedDataPoint[] = Object.entries(aggregated).map(
      ([key, { sum, count }]) => ({
        key,
        value: sum,
        count,
        average: sum / count,
      })
    );

    return {
      chartData,
      isEmpty: chartData.length === 0,
      isLoading: false,
      count: chartData.length,
    };
  }, [data, keyFn, valueFn, enabled]);

  return result;
}


export interface TimeSeriesOptions extends UseChartDataOptions {

  dateField?: string;

  valueField?: string;

  dateFormatter?: (date: string) => string;
}

export function useTimeSeriesChartData<T extends Record<string, unknown>>(
  data: T[] | undefined | null,
  options: TimeSeriesOptions = {}
): UseChartDataResult<T & { formattedDate: string }> {
  const {
    enabled = true,
    dateField = 'date',
    dateFormatter = (d) => d,
  } = options;

  const result = useMemo(() => {
    if (!enabled || !data || !Array.isArray(data)) {
      return {
        chartData: [] as (T & { formattedDate: string })[],
        isEmpty: true,
        isLoading: !enabled,
        count: 0,
      };
    }

    const sortedData = [...data]
      .sort((a, b) => {
        const dateA = new Date(a[dateField] as string).getTime();
        const dateB = new Date(b[dateField] as string).getTime();
        return dateA - dateB;
      })
      .map((item) => ({
        ...item,
        formattedDate: dateFormatter(item[dateField] as string),
      }));

    return {
      chartData: sortedData,
      isEmpty: sortedData.length === 0,
      isLoading: false,
      count: sortedData.length,
    };
  }, [data, enabled, dateField, dateFormatter]);

  return result;
}

