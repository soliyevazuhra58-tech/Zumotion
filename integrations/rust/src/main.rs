use std::env;
use std::process::{Command, ExitCode};

fn main() -> ExitCode {
    let args: Vec<String> = env::args().collect();
    if args.len() < 2 {
        eprintln!("Usage: zumotion-rust-bridge <file.zum> [time] [output.svg]");
        return ExitCode::from(2);
    }

    let source = &args[1];
    let time = args.get(2).map(String::as_str).unwrap_or("0");
    let output = args.get(3).map(String::as_str).unwrap_or("frame.svg");

    match Command::new("zumotion")
        .args(["render", source, "--time", time, "--output", output])
        .status()
    {
        Ok(status) if status.success() => ExitCode::SUCCESS,
        Ok(status) => {
            eprintln!("Zumotion exited with status: {status}");
            ExitCode::from(status.code().unwrap_or(1) as u8)
        }
        Err(error) => {
            eprintln!("Could not start the zumotion CLI: {error}");
            ExitCode::FAILURE
        }
    }
}
