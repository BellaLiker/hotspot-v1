import { useCallback, useEffect, useState } from "react";
import { message } from "antd";
import { api } from "./api";

// Load data from the backend; reload() loads it again
export function useData(path, start = []) {
    const [data, setData] = useState(start);
    const reload = useCallback(
        () => api(path).then(setData).catch((err) => message.error(err.message)),
        [path]
    );
    useEffect(() => { reload(); }, [reload]);
    return [data, reload];
}
