#include <cstdlib>
#include <iostream>
#include <string>

int main(int argc, char* argv[]) {
    if (argc < 2) {
        std::cerr << "Usage: zumotion-cpp-bridge <file.zum> [time] [output.svg]\n";
        return 2;
    }

    const std::string source = argv[1];
    const std::string time = argc > 2 ? argv[2] : "0";
    const std::string output = argc > 3 ? argv[3] : "frame.svg";

    // Quote arguments for a simple shell invocation. For untrusted paths,
    // prefer a platform-specific process API rather than std::system.
    const std::string command =
        "zumotion render \"" + source + "\" --time \"" + time +
        "\" --output \"" + output + "\"";

    const int result = std::system(command.c_str());
    if (result != 0) {
        std::cerr << "Zumotion CLI failed with exit code " << result << "\n";
        return result;
    }
    return 0;
}
