import React, { useEffect, useState } from "react";
import { FiClock, FiRefreshCcw } from "react-icons/fi";

const two = (value: number) => String(value).padStart(2, "0");

const Timer: React.FC = () => {
	const [running, setRunning] = useState(false);
	const [time, setTime] = useState(0);

	useEffect(() => {
		if (!running) return;
		const interval = setInterval(() => setTime((value) => value + 1), 1000);
		return () => clearInterval(interval);
	}, [running]);

	const style = "flex min-h-[36px] items-center gap-2 rounded bg-elevated px-2 hover:text-goldenAmber";
	return running ? (
		<button type='button' className={style} onClick={() => (setRunning(false), setTime(0))} aria-label='Stop and reset the timer'>
			<span className='tabular-nums'>{`${two(Math.floor(time / 3600))}:${two(Math.floor(time / 60) % 60)}:${two(time % 60)}`}</span>
			<FiRefreshCcw aria-hidden='true' />
		</button>
	) : (
		<button type='button' className={style} onClick={() => setRunning(true)} aria-label='Start the timer'>
			<FiClock size={20} aria-hidden='true' />
		</button>
	);
};

export default Timer;
